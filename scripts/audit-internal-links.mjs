/**
 * Audits every internal link in src/pages and in the navigation configs under src/components.
 *
 * Fails when a root-relative link names no page. Such a link redirects because its page moved,
 * or it returns 404. Either way the reader pays an extra hop or lands on an error page, and the
 * site crawler reports the URL as ignored or failed. A redirect hides the problem until the rule
 * behind it changes, so a link must name the page itself.
 *
 * It also fails when a link's #fragment matches no heading id on the target page. Such a link
 * leaves the reader at the top of the page instead of at the section. The ids come from
 * pageHeadings() in lib/heading-ids.mjs. The audit percent-decodes the fragment and compares it
 * with the ids exactly. Bare #id links are the heading-anchor audit's job. Fragments of links to
 * pages that are not Markdown are not checked, and the audit prints how many it skipped.
 *
 * Markdown links and Markdoc href attributes count, outside frontmatter, code fences and inline
 * code. In src/components, string-literal hrefs count, because navigation configs write their
 * links that way. So does each product config's path, which the product cards, the mobile product
 * switcher and the sidebar header link. Links built at runtime from other values are not checked.
 *
 * A reference to a file in public/ is left alone. Whether it needs the /docs base path depends on
 * the element that renders it, which this audit cannot see.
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
import { fileURLToPath } from 'node:url'

import { decodeFragment, pageHeadings } from './lib/heading-ids.mjs'
import { gitFiles, pageUrlPath, stripNonProse } from './lib/source-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE_PATH = '/docs'

const asJson = process.argv.includes('--json')

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')

const pageFiles = gitFiles('src/pages').filter((file) => /\.(md|jsx?)$/.test(file) && !/(^|\/)_/.test(file))
const pages = new Set(['/', ...pageFiles.map((file) => pageUrlPath(path.relative('src/pages', file)))])
const markdownPages = new Map(pageFiles.filter((file) => file.endsWith('.md')).map((file) => [pageUrlPath(path.relative('src/pages', file)), file]))
const headingIds = new Map()
function idsOf(url) {
  const file = markdownPages.get(url)
  if (file && !headingIds.has(url)) headingIds.set(url, new Set(pageHeadings(read(file)).map((h) => h.id)))
  return headingIds.get(url)
}
const publicFiles = new Set(gitFiles('public').map((file) => file.slice('public'.length)))

const MARKDOWN_LINK = /\]\(\s*<?(\/[^)\s>]*)/g
const MARKDOC_HREF = /\bhref\s*=\s*"(\/[^"]*)"/g
const REFERENCE_DEFINITION = /^\s*\[[^\]]+\]:\s*<?(\/[^\s>]+)/g
const COMPONENT_HREF = /\bhref\s*[:=]\s*['"](\/[^'"]*)['"]/g
const PRODUCT_PATH = /^\s*path\s*:\s*['"`]([^'"`$]*)['"`]/g

function matches(line, patterns) {
  return patterns.flatMap((pattern) => [...line.matchAll(pattern)].map((m) => m[1])).filter((link) => !link.startsWith('//'))
}

/** Blanks out block comments and whole-line comments, keeping line numbers. Commented-out links never render. */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ''))
    .split('\n')
    .map((line) => (line.trimStart().startsWith('//') ? '' : line))
}

function markdownLinks(file) {
  return stripNonProse(read(file)).flatMap((line, i) =>
    matches(line.replace(/`[^`]*`/g, ''), [MARKDOWN_LINK, MARKDOC_HREF, REFERENCE_DEFINITION]).map((link) => ({ file, line: i + 1, link })),
  )
}

function componentLinks(file) {
  const isProductConfig = file.startsWith('src/components/products/')
  return stripComments(read(file)).flatMap((line, i) => {
    const links = matches(line, [COMPONENT_HREF])
    if (isProductConfig) links.push(...matches(line, [PRODUCT_PATH]).map((productPath) => `/${productPath}`))
    return links.map((link) => ({ file, line: i + 1, link }))
  })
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

const links = [
  ...pageFiles.filter((file) => file.endsWith('.md')).sort().flatMap(markdownLinks),
  ...gitFiles('src/components').filter((file) => /\.jsx?$/.test(file)).sort().flatMap(componentLinks),
]

const failures = []
let publicFileReferences = 0
let uncheckedFragments = 0
for (const entry of links) {
  const target = pathOf(entry.link)
  if (target === '' || pages.has(target)) {
    const fragment = fragmentOf(entry.link)
    if (fragment === null) continue
    const ids = idsOf(target)
    if (!ids) uncheckedFragments++
    else if (!ids.has(fragment)) failures.push({ ...entry, problem: 'no such section' })
    continue
  }
  const withoutBase = target.startsWith(`${BASE_PATH}/`) ? target.slice(BASE_PATH.length) : target
  if (publicFiles.has(withoutBase)) {
    publicFileReferences++
    continue
  }
  failures.push({ ...entry, problem: 'no such page' })
}

if (asJson) {
  const totals = { checked: links.length, publicFileReferences, uncheckedFragments, failing: failures.length }
  console.log(JSON.stringify({ totals, failures }, null, 2))
} else {
  for (const f of failures) console.log(`${f.file}:${f.line}  ${f.link}  (${f.problem})`)
  const noPage = failures.filter((f) => f.problem === 'no such page').length
  console.log(
    `\n${links.length} internal links checked: ${noPage} name no page, ${failures.length - noPage} name a section their page lacks. ` +
      `${uncheckedFragments} links to sections of pages that are not Markdown were not checked. ` +
      `${publicFileReferences} references to files in public/ were left alone.`,
  )
}
process.exit(failures.length ? 1 : 0)
