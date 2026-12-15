/**
 * Audits every internal link in src/pages and in the navigation hrefs under src/components.
 *
 * Fails when a root-relative link points at neither a page nor a file in public/. Such a link
 * redirects because its page moved, or it returns 404. Either way the reader pays an extra hop
 * or lands on an error page, and the site crawler reports the URL as ignored or failed. A
 * redirect hides the problem until the rule behind it changes, so a link must name the page itself.
 *
 * Markdown links and Markdoc href attributes count, outside frontmatter, code fences and inline
 * code. In src/components, string-literal hrefs count, because navigation configs write their
 * links that way. So does each product config's path, which the product cards, the mobile
 * product switcher and the sidebar header link.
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

import { stripNonProse, walkMarkdown } from './lib/markdown-source.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PAGES_DIR = path.join(ROOT, 'src', 'pages')
const PUBLIC_DIR = path.join(ROOT, 'public')
const COMPONENTS_DIR = path.join(ROOT, 'src', 'components')
const PRODUCTS_DIR = path.join(COMPONENTS_DIR, 'products')

const asJson = process.argv.includes('--json')

function listFiles(dir, keep) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(full, keep))
    else if (keep(entry.name)) out.push(full)
  }
  return out
}

/** Every path a link may target: each page in each locale, Next routes, and each public file. */
function linkTargets() {
  const targets = new Set(['/'])
  for (const file of listFiles(PAGES_DIR, (name) => /\.(md|jsx?)$/.test(name))) {
    const parts = path.relative(PAGES_DIR, file).replace(/\\/g, '/').replace(/\.(md|jsx?)$/, '').split('/')
    if (parts.some((part) => part.startsWith('_'))) continue
    // English pages live in src/pages/en but are served from the root.
    if (parts[0] === 'en') parts.shift()
    if (parts.at(-1) === 'index') parts.pop()
    targets.add(`/${parts.join('/')}`)
  }
  for (const file of listFiles(PUBLIC_DIR, () => true)) {
    targets.add(`/${path.relative(PUBLIC_DIR, file).replace(/\\/g, '/')}`)
  }
  return targets
}

/** The path a link resolves to, without its fragment, query or trailing slash. */
function pathOf(link) {
  const bare = link.split('#')[0].split('?')[0]
  return bare.length > 1 ? bare.replace(/\/+$/, '') : bare
}

const MARKDOWN_LINK = /\]\(\s*<?(\/[^)\s>]*)/g
const MARKDOC_HREF = /\bhref\s*=\s*"(\/[^"]*)"/g
const REFERENCE_DEFINITION = /^\s*\[[^\]]+\]:\s*<?(\/[^\s>]+)/g
const COMPONENT_HREF = /\bhref\s*[:=]\s*['"](\/[^'"]*)['"]/g
const PRODUCT_PATH = /^\s*path\s*:\s*['"`]([^'"`$]*)['"`]/g

function linksIn(line, patterns) {
  const out = []
  for (const pattern of patterns) {
    for (const m of line.matchAll(pattern)) if (!m[1].startsWith('//')) out.push(m[1])
  }
  return out
}

const targets = linkTargets()
const failures = []
let checked = 0

const check = (file, lineNumber, link) => {
  checked++
  const target = pathOf(link)
  if (target === '' || targets.has(target)) return
  failures.push({ file: path.relative(ROOT, file), line: lineNumber, link })
}

for (const file of walkMarkdown(PAGES_DIR).sort()) {
  stripNonProse(fs.readFileSync(file, 'utf8')).forEach((raw, i) => {
    const line = raw.replace(/`[^`]*`/g, '')
    for (const link of linksIn(line, [MARKDOWN_LINK, MARKDOC_HREF, REFERENCE_DEFINITION])) check(file, i + 1, link)
  })
}

/** Blanks out block comments and whole-line comments, keeping line numbers. Commented-out links never render. */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ''))
    .split('\n')
    .map((line) => (line.trimStart().startsWith('//') ? '' : line))
}

for (const file of listFiles(COMPONENTS_DIR, (name) => /\.jsx?$/.test(name)).sort()) {
  const isProductConfig = file.startsWith(PRODUCTS_DIR + path.sep)
  stripComments(fs.readFileSync(file, 'utf8')).forEach((line, i) => {
    for (const link of linksIn(line, [COMPONENT_HREF])) check(file, i + 1, link)
    if (isProductConfig) for (const m of line.matchAll(PRODUCT_PATH)) check(file, i + 1, `/${m[1]}`)
  })
}

if (asJson) {
  console.log(JSON.stringify({ totals: { checked, failing: failures.length }, failures }, null, 2))
} else {
  for (const f of failures) console.log(`${f.file}:${f.line}  ${f.link}`)
  console.log(`\n${checked} internal links checked, ${failures.length} point at neither a page nor a public file.`)
}
process.exit(failures.length ? 1 : 0)
