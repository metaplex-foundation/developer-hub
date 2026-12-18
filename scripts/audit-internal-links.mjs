/**
 * Audits every internal link in src/pages and in the navigation configs under src/components.
 *
 * Fails when a link names no page. Such a link redirects because its page moved, or it returns
 * 404. Either way the reader pays an extra hop or lands on an error page, and the site crawler
 * reports the URL as ignored or failed. A redirect hides the problem until the rule behind it
 * changes, so a link must name the page itself.
 *
 * It also fails when a link's #fragment matches no heading id on the target page. Such a link
 * leaves the reader at the top of the page instead of at the section. The ids come from
 * pageHeadings() in lib/heading-ids.mjs. The audit percent-decodes the fragment and compares it
 * with the ids exactly. Bare #id links are the heading-anchor audit's job. Fragments of links to
 * pages that are not Markdown are not checked, and the audit prints how many it skipped.
 *
 * On a page under /ja, /ko or /zh, a link also fails when it names a page outside that locale
 * while the locale has the same page, such as /smart-contracts/core on a Japanese page when
 * /ja/smart-contracts/core exists. A link in a page renders as written, so such a link would take
 * the reader out of their language. A page may still link its own English version, which a
 * shortened translation names as the place to read the rest.
 *
 * In Markdown, a link is resolved the way the browser resolves it on the page's own URL, so
 * root-relative and relative links are both checked. A link to our own docs written as an
 * absolute URL fails, because it leaves the reader's locale and the audit cannot follow it.
 *
 * Markdown links, reference definitions and Markdoc href attributes count, outside frontmatter,
 * code fences, inline code and HTML comments. In src/components, string-literal root-relative
 * hrefs count, because navigation configs write their links that way. So does each product
 * config's path, which the product cards, the mobile product switcher and the sidebar header
 * link. Links held under other keys or built at runtime are not checked.
 *
 * A reference to a file in public/ is checked only for existence. Whether it needs the /docs base
 * path depends on the element that renders it, which this audit cannot see.
 *
 * File lists come from git, so a build's generated files do not change the verdict.
 *
 * Zero tolerance: every failing link fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-internal-links.mjs         # audit, exit 1 on any failure
 *   node scripts/audit-internal-links.mjs --json  # machine-readable report
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { decodeFragment, pageHeadings } from './lib/heading-ids.mjs'
import { gitFiles, pageUrlPath, stripNonProse } from './lib/source-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE_PATH = '/docs'
const ORIGIN = 'https://site.invalid'
const OWN_DOCS = /^https?:\/\/(?:(?:www\.)?metaplex\.com\/docs(?:[/?#]|$)|docs\.metaplex\.com|developers\.metaplex\.com)/i

const MARKDOWN_LINK = /\]\(\s*<?([^)\s>]+)/g
const MARKDOC_HREF = /\bhref\s*=\s*"([^"]*)"/g
const REFERENCE_DEFINITION = /^\s*\[[^\]]+\]:\s*<?([^\s>]+)/g
const COMPONENT_HREF = /\bhref\s*[:=]\s*['"](\/[^'"]*)['"]/g
const PRODUCT_PATH = /^\s*path\s*:\s*['"`]([^'"`$]*)['"`]/g
const LOCALE_PREFIX = /^\/(ja|ko|zh)(?=\/|$)/

const NO_PAGE = 'no such page'
const NO_SECTION = 'no such section'
const OTHER_LOCALE = "outside the page's locale"

/**
 * Resolves a link as written on a page at pageUrl, such as /dev-tools/umi/accounts.
 * Returns { link } with the root-relative link it opens, { problem } when it cannot be internal,
 * or null for an external, in-page or non-web link.
 */
export function resolveLink(target, pageUrl) {
  if (OWN_DOCS.test(target)) return { problem: 'absolute link to our own docs; use a root-relative link' }
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#') || target.startsWith('//')) return null
  if (target.startsWith('/')) return { link: target }
  const url = new URL(target, `${ORIGIN}${BASE_PATH}${pageUrl === '/' ? '' : pageUrl}`)
  if (url.pathname !== BASE_PATH && !url.pathname.startsWith(`${BASE_PATH}/`)) return { problem: 'resolves outside /docs' }
  return { link: `${url.pathname.slice(BASE_PATH.length) || '/'}${url.search}${url.hash}` }
}

/**
 * The page in the locale of pageUrl that a link should name instead, or null when the link is fine.
 * A link is fine when it stays in the locale, when the locale lacks the page, or when it opens the
 * page's own English version.
 */
export function sameLocalePage(link, pageUrl, pages) {
  const linkPath = pathOf(link)
  const locale = LOCALE_PREFIX.exec(pageUrl)?.[1]
  const linkLocale = LOCALE_PREFIX.exec(linkPath)?.[1]
  if (!locale || linkLocale === locale) return null
  const page = `/${locale}${linkPath.replace(LOCALE_PREFIX, '')}`.replace(/\/$/, '')
  if (!linkLocale && page === pageUrl) return null
  return pages.has(page) ? page : null
}

/** The path a link resolves to, without its fragment, query or trailing slash. */
function pathOf(link) {
  const bare = link.split('#')[0].split('?')[0]
  return bare.length > 1 ? bare.replace(/\/+$/, '') : bare
}

function fragmentOf(link) {
  const hash = link.indexOf('#')
  return hash === -1 ? null : decodeFragment(link.slice(hash + 1))
}

function matches(line, patterns) {
  return patterns.flatMap((pattern) => [...line.matchAll(pattern)].map((m) => m[1]))
}

/** Blanks out block comments and whole-line comments, keeping line numbers. Commented-out links never render. */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ''))
    .split('\n')
    .map((line) => (line.trimStart().startsWith('//') ? '' : line))
}

/** Every internal link written in a Markdown page, with the problem the page's locale gives it, if any. */
export function markdownLinks(file, pageUrl, source, pages) {
  return stripNonProse(source).flatMap((line, i) =>
    matches(line.replace(/`[^`]*`/g, ''), [MARKDOWN_LINK, MARKDOC_HREF, REFERENCE_DEFINITION]).flatMap((target) => {
      const resolved = resolveLink(target, pageUrl)
      if (!resolved) return []
      const entry = { file, line: i + 1, target, link: target, ...resolved }
      const use = resolved.link && sameLocalePage(resolved.link, pageUrl, pages)
      return [use ? { ...entry, problem: OTHER_LOCALE, use } : entry]
    }),
  )
}

function main() {
  const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
  const pageFiles = gitFiles('src/pages').filter((file) => /\.(md|jsx?)$/.test(file) && !/(^|\/)_/.test(file))
  const urlOf = (file) => pageUrlPath(path.relative('src/pages', file))
  const pages = new Set(['/', ...pageFiles.map(urlOf)])
  const markdownPages = new Map(pageFiles.filter((file) => file.endsWith('.md')).map((file) => [urlOf(file), file]))
  const headingIds = new Map()
  const idsOf = (url) => {
    const file = markdownPages.get(url)
    if (file && !headingIds.has(url)) headingIds.set(url, new Set(pageHeadings(read(file)).map((h) => h.id)))
    return headingIds.get(url)
  }
  const publicFiles = new Set(gitFiles('public').map((file) => file.slice('public'.length)))

  const componentLinks = (file) => {
    const isProductConfig = file.startsWith('src/components/products/')
    return stripComments(read(file)).flatMap((line, i) => {
      const links = matches(line, [COMPONENT_HREF]).filter((link) => !link.startsWith('//'))
      if (isProductConfig) links.push(...matches(line, [PRODUCT_PATH]).map((productPath) => `/${productPath}`))
      return links.map((link) => ({ file, line: i + 1, link }))
    })
  }

  const links = [
    ...pageFiles.filter((file) => file.endsWith('.md')).sort().flatMap((file) => markdownLinks(file, urlOf(file), read(file), pages)),
    ...gitFiles('src/components').filter((file) => /\.jsx?$/.test(file)).sort().flatMap(componentLinks),
  ]

  const failures = []
  let publicFileReferences = 0
  let uncheckedFragments = 0
  for (const entry of links) {
    if (entry.problem) {
      failures.push(entry)
      continue
    }
    const target = pathOf(entry.link)
    if (target === '' || pages.has(target)) {
      const fragment = fragmentOf(entry.link)
      if (fragment === null) continue
      const ids = idsOf(target)
      if (!ids) uncheckedFragments++
      else if (!ids.has(fragment)) failures.push({ ...entry, problem: NO_SECTION })
      continue
    }
    const withoutBase = target.startsWith(`${BASE_PATH}/`) ? target.slice(BASE_PATH.length) : target
    if (publicFiles.has(withoutBase)) {
      publicFileReferences++
      continue
    }
    failures.push({ ...entry, problem: NO_PAGE })
  }

  if (process.argv.includes('--json')) {
    const totals = { checked: links.length, publicFileReferences, uncheckedFragments, failing: failures.length }
    console.log(JSON.stringify({ totals, failures }, null, 2))
  } else {
    const shown = (f) => (f.target && f.target !== f.link ? `${f.target} -> ${decodeFragment(f.link)}` : f.link)
    for (const f of failures) console.log(`${f.file}:${f.line}  ${shown(f)}  (${f.problem}${f.use ? `; use ${f.use}` : ''})`)
    const count = (problem) => failures.filter((f) => f.problem === problem).length
    const counted = count(NO_PAGE) + count(NO_SECTION) + count(OTHER_LOCALE)
    console.log(
      `\n${links.length} internal links checked: ${count(NO_PAGE)} name no page, ${count(NO_SECTION)} name a section their page lacks, ` +
        `${count(OTHER_LOCALE)} leave their page's locale although the page exists in it, ` +
        `${failures.length - counted} are absolute or leave /docs. ` +
        `${uncheckedFragments} links to sections of pages that are not Markdown were not checked. ` +
        `${publicFileReferences} references to files in public/ were left alone.`,
    )
  }
  process.exitCode = failures.length ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
