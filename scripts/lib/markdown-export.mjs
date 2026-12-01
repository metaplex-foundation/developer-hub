/**
 * Shared helpers for exporting docs pages as plain Markdown for AI agents.
 *
 * Used by:
 *   - scripts/generate-markdown-pages.mjs  (public/<page>.md for every page)
 *   - scripts/generate-llms-txt.mjs        (llms.txt, llms-full.txt, per-product llms.txt)
 *
 * The page sources are Markdoc. This module turns them into Markdown an agent
 * can read without rendering: frontmatter becomes a title/description header,
 * imported code examples are inlined from src/examples, partials are inlined,
 * diagrams and UI-only widgets are dropped, and relative links become absolute.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..', '..')

export const SITE_URL = 'https://www.metaplex.com/docs'
export const PAGES_DIR = path.join(ROOT, 'src', 'pages', 'en')
export const PUBLIC_DIR = path.join(ROOT, 'public')
const EXAMPLES_DIR = path.join(ROOT, 'src', 'examples')
const PARTIALS_DIR = path.join(ROOT, 'markdoc', 'partials')
const PROTOCOL_FEES_FILE = path.join(ROOT, 'src', 'config', 'protocol-fees.json')
const PACKAGES_FILE = path.join(ROOT, 'src', 'components', 'helperComponents', 'packages.js')

// Deprecated program and tool docs, left out of llms.txt for cleaner output
// (formerly under /legacy-documentation). Their .md pages are still generated.
export const DEPRECATED_PATHS = [
  '/smart-contracts/auction-house',
  '/smart-contracts/fixed-price-sale',
  '/smart-contracts/gumdrop',
  '/smart-contracts/token-entangler',
  '/dev-tools/solita',
  '/dev-tools/beet',
  '/dev-tools/cusper',
  '/dev-tools/rust-bin',
  '/dev-tools/mobile-sdks',
]

export function isDeprecated(urlPath) {
  return DEPRECATED_PATHS.some((p) => urlPath === p || urlPath.startsWith(`${p}/`))
}

/**
 * Parse flat frontmatter keys (title, metaTitle, description).
 * Nested YAML lists are ignored; only single-line scalars are read.
 */
export function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}
  const frontmatter = {}
  for (const line of match[1].split(/\r?\n/)) {
    if (/^\s/.test(line)) continue
    const colonIndex = line.indexOf(':')
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim()
      let value = line.slice(colonIndex + 1).trim().replace(/\r$/, '')
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      frontmatter[key] = value
    }
  }
  return frontmatter
}

export function stripFrontmatter(content) {
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
}

export function getMarkdownFiles(dir) {
  const files = []
  if (!fs.existsSync(dir)) return files
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...getMarkdownFiles(fullPath))
    else if (entry.name.endsWith('.md')) files.push(fullPath)
  }
  return files
}

/** src/pages/en/smart-contracts/core/index.md -> /smart-contracts/core */
export function filePathToUrlPath(filePath) {
  let urlPath = path.relative(PAGES_DIR, filePath).replace(/\\/g, '/').replace(/\.md$/, '')
  if (urlPath.endsWith('/index')) urlPath = urlPath.slice(0, -6)
  if (urlPath === 'index') urlPath = ''
  return '/' + urlPath
}

/** /smart-contracts/core -> /smart-contracts/core.md, / -> /index.md */
export function urlPathToMarkdownPath(urlPath) {
  return urlPath === '/' || urlPath === '' ? '/index.md' : `${urlPath}.md`
}

/** Collect every English page with a title. */
export function collectPages() {
  const pages = []
  for (const filePath of getMarkdownFiles(PAGES_DIR)) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8')
      const frontmatter = parseFrontmatter(content)
      if (!frontmatter.title && !frontmatter.metaTitle) continue
      const title = frontmatter.title || frontmatter.metaTitle.split('|')[0].trim()
      const urlPath = filePathToUrlPath(filePath)
      pages.push({
        filePath,
        urlPath,
        markdownPath: urlPathToMarkdownPath(urlPath),
        title,
        description: frontmatter.description || '',
        content,
      })
    } catch (error) {
      console.warn(`Warning: Could not parse ${filePath}: ${error.message}`)
    }
  }
  return pages
}

// --- Markdoc -> Markdown ---------------------------------------------------

function parseAttributes(str) {
  const attrs = {}
  const re = /([a-zA-Z_-]+)=("([^"]*)"|'([^']*)'|(\S+))/g
  let m
  while ((m = re.exec(str))) attrs[m[1]] = m[3] ?? m[4] ?? m[5]
  return attrs
}

const FRAMEWORK_FILES = {
  umi: { files: ['umi.ts', 'umi.js'], lang: 'ts', label: 'Umi' },
  kit: { files: ['kit.ts', 'kit.js'], lang: 'ts', label: 'Kit' },
  shank: { files: ['shank.rs'], lang: 'rust', label: 'Rust (Shank)' },
  anchor: { files: ['anchor.rs'], lang: 'rust', label: 'Rust (Anchor)' },
  cli: { files: ['cli.sh'], lang: 'bash', label: 'CLI' },
  curl: { files: ['curl.sh'], lang: 'bash', label: 'cURL' },
  das: { files: ['das.js'], lang: 'js', label: 'DAS' },
}

/**
 * Problems found while converting, reported by the generator scripts:
 * `dropped` counts tags with no Markdown rendering (name -> count), and
 * `warnings` lists tags that should have produced content but didn't.
 */
export const conversionReport = { dropped: new Map(), warnings: [] }
let currentPage = ''
// The page's protected code blocks (see protectFences). Code that tags inline
// (imported examples, partials) goes here too, so later rewriting and
// whitespace cleanup never touch it.
let currentFences = []

function protectCode(block) {
  currentFences.push(block)
  return `\u0000FENCE${currentFences.length - 1}\u0000`
}

// Left where a tag with no Markdown rendering was removed, so a heading whose
// only content was that tag can be dropped too (see dropEmptyHeadings).
const DROPPED = '\u0000DROPPED\u0000'

function warn(message) {
  conversionReport.warnings.push(`${currentPage}: ${message}`)
}

function cleanExampleSource(code) {
  return code
    .split('\n')
    .filter((line) => !/^\s*(\/\/|#)\s*\[\/?(IMPORTS|SETUP|MAIN|OUTPUT)\]\s*$/.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function renderImportedCode(attrs) {
  const dir = path.join(EXAMPLES_DIR, attrs.from || '')
  if (!attrs.from || !fs.existsSync(dir)) {
    warn(`code-tabs-imported from="${attrs.from}" has no example directory`)
    return ''
  }
  const frameworks = (attrs.frameworks || 'kit,umi,shank,anchor').split(',').map((f) => f.trim())
  const blocks = []
  for (const fw of frameworks) {
    const spec = FRAMEWORK_FILES[fw]
    if (!spec) continue
    const file = spec.files.map((f) => path.join(dir, f)).find((f) => fs.existsSync(f))
    if (!file) continue
    const code = cleanExampleSource(fs.readFileSync(file, 'utf-8'))
    if (!code) continue
    blocks.push(`${spec.label}:\n\n${protectCode(`\`\`\`${spec.lang}\n${code}\n\`\`\``)}`)
  }
  if (!blocks.length) warn(`code-tabs-imported from="${attrs.from}" rendered no code`)
  return blocks.join('\n\n')
}

function renderPartial(attrs) {
  const file = path.join(PARTIALS_DIR, attrs.file || '')
  if (!attrs.file || !fs.existsSync(file)) return ''
  return protectFences(stripFrontmatter(fs.readFileSync(file, 'utf-8')).trim(), currentFences)
}

// --- Protocol fees ({% fee %} and {% protocol-fees %}) ---------------------
// Same data and lookup as src/components/Fee.jsx and ProtocolFees.jsx.

let protocolFeeData
function findFeeProduct(name) {
  protocolFeeData ??= JSON.parse(fs.readFileSync(PROTOCOL_FEES_FILE, 'utf-8'))
  const key = Object.keys(protocolFeeData).find((p) => p === name || p.endsWith(`/${name}`))
  return key ? protocolFeeData[key] : null
}

function formatFeeType(key) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim()
}

function renderFee(attrs) {
  const fee = findFeeProduct(attrs.product || '')?.fees?.[attrs.config]?.[attrs.fee]
  const value = typeof fee === 'string' ? fee : fee?.[attrs.field || 'solana']
  if (!value) warn(`fee product="${attrs.product}" config="${attrs.config}" fee="${attrs.fee}" not found`)
  return value || ''
}

function feeTable(fees) {
  const notes = []
  const rows = Object.entries(fees).map(([type, fee]) => {
    const value = typeof fee === 'string' ? fee : fee?.solana || '-'
    const label = (typeof fee === 'object' && fee?.label) || formatFeeType(type)
    let mark = ''
    if (typeof fee === 'object' && fee?.notes) {
      if (!notes.includes(fee.notes)) notes.push(fee.notes)
      mark = '*'.repeat(notes.indexOf(fee.notes) + 1)
    }
    return `| ${label} | ${value}${mark} |`
  })
  const out = ['| Instruction | Solana |', '| --- | --- |', ...rows]
  if (notes.length) out.push('', ...notes.map((n, i) => `${'*'.repeat(i + 1)} ${n}`))
  return out.join('\n')
}

function renderProtocolFees(attrs) {
  const product = findFeeProduct(attrs.program || '')
  if (!product?.fees) {
    warn(`protocol-fees program="${attrs.program}" not found`)
    return ''
  }
  if (attrs.config) {
    if (product.fees[attrs.config]) return feeTable(product.fees[attrs.config])
    warn(`protocol-fees config="${attrs.config}" not found`)
    return ''
  }
  const first = Object.values(product.fees)[0]
  const nested = first && typeof first === 'object' && !first.solana
  if (!nested) return feeTable(product.fees)
  return Object.entries(product.fees)
    .map(([config, fees]) => `**${product.titles?.[config] || formatFeeType(config)}**\n\n${feeTable(fees)}`)
    .join('\n\n')
}

// --- Packages ({% packagesUsed %}) -------------------------------------------

let installationPackages
function loadPackages() {
  // packages.js is a plain `export const` data module; evaluate it without
  // relying on Node's ESM detection for a .js file in a CommonJS package.
  const src = fs.readFileSync(PACKAGES_FILE, 'utf-8').replace(/^export\s+const\s+installationPackages\s*=/m, 'return')
  return new Function(src)()
}

function renderPackagesUsed(rawAttrs, attrs) {
  installationPackages ??= loadPackages()
  const list = (rawAttrs.match(/packages=\[([^\]]*)\]/)?.[1] || '')
    .split(',')
    .map((p) => p.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
  if (!list.length) return ''
  const type = attrs.type || 'npm'
  const lines = list.map((name) => {
    const known = installationPackages[name]
    if (type === 'rust' || type === 'crates') {
      const crate = known?.crate || name
      return `- [${crate}](https://crates.io/crates/${crate})`
    }
    const pkg = known?.npm || name
    return `- [${pkg}](https://www.npmjs.com/package/${pkg})`
  })
  return `Packages used:\n\n${lines.join('\n')}`
}

function absoluteUrl(href) {
  if (href.startsWith('/')) return `${SITE_URL}${href}`
  return href
}

// Block tags whose contents are dropped (visual diagrams).
const DROPPED_BLOCKS = ['diagram']

/**
 * Replace each fenced code block with a placeholder (its text saved in
 * `fences`). Follows CommonMark: the fence is the full run of ``` or ~~~,
 * and the block closes at a line with a run of the same character at least
 * as long and nothing after it, so a ```` block that wraps a ``` example
 * stays whole. An unclosed fence runs to the end of the page.
 */
function protectFences(body, fences) {
  const lines = body.split('\n')
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^([ \t]*)(`{3,}|~{3,})(.*)$/)
    if (!open || (open[2][0] === '`' && open[3].includes('`'))) {
      out.push(lines[i])
      continue
    }
    const [, indent, fence, info] = open
    const closing = new RegExp(`^[ \\t]*${fence[0] === '`' ? '`' : '~'}{${fence.length},}[ \\t]*$`)
    let j = i + 1
    while (j < lines.length && !closing.test(lines[j])) j++
    const lang = info.replace(/\{%[\s\S]*?%\}/g, '').trim()
    const code = lines.slice(i + 1, j)
    fences.push([`${indent}${fence}${lang}`, ...code, `${indent}${fence}`].join('\n'))
    out.push(`\u0000FENCE${fences.length - 1}\u0000`)
    i = j
  }
  return out.join('\n')
}

/**
 * Convert one Markdoc page source into agent-friendly Markdown.
 */
export function markdocToMarkdown(source, { title, description, urlPath }) {
  currentPage = urlPath
  let body = stripFrontmatter(source)

  // Protect fenced code blocks so tag rewriting never touches code.
  // Fence info strings may carry Markdoc attributes ({% title="x" %}); keep only the language.
  const fences = []
  currentFences = fences
  body = protectFences(body, fences)

  for (const tag of DROPPED_BLOCKS) {
    body = body.replace(new RegExp(`\\{%\\s*${tag}\\b[\\s\\S]*?\\{%\\s*/${tag}\\s*%\\}`, 'g'), DROPPED)
  }

  // Self-closing tags with content we can inline.
  body = body.replace(/\{%\s*([a-zA-Z-]+)((?:(?!%\}).)*?)\/%\}/gs, (_, name, rawAttrs) => {
    const attrs = parseAttributes(rawAttrs)
    switch (name) {
      case 'code-tabs-imported':
        return renderImportedCode(attrs)
      case 'partial':
        return renderPartial(attrs)
      case 'quick-link':
        return `- [${attrs.title || attrs.href}](${absoluteUrl(attrs.href || '')})${attrs.description ? `: ${attrs.description}` : ''}`
      case 'image':
      case 'figure':
        return attrs.src ? `![${attrs.alt || ''}](${absoluteUrl(attrs.src)})` : ''
      case 'fee':
        return renderFee(attrs)
      case 'protocol-fees':
        return renderProtocolFees(attrs)
      case 'packagesUsed':
        return renderPackagesUsed(rawAttrs, attrs)
      case 'official-links':
      case 'stability-index':
        // Data lives in the React component; point to the rendered page.
        return `_This table is on the HTML page: ${SITE_URL}${urlPath === '/' ? '' : urlPath}_`
      default:
        // No Markdown rendering (diagram nodes, interactive widgets). Counted
        // so the generator can report what was dropped.
        conversionReport.dropped.set(name, (conversionReport.dropped.get(name) || 0) + 1)
        return DROPPED
    }
  })

  // Opening tags: keep titles as bold labels, drop the rest of the wrapper.
  body = body.replace(/\{%\s*([a-zA-Z-]+)(\s(?:(?!%\}).)*?)?%\}/gs, (_, name, rawAttrs = '') => {
    const attrs = parseAttributes(rawAttrs)
    switch (name) {
      case 'callout':
        return `> **${attrs.title || (attrs.type ? attrs.type[0].toUpperCase() + attrs.type.slice(1) : 'Note')}:**`
      case 'dialect':
      case 'totem-accordion':
        return attrs.title ? `**${attrs.title}**` : ''
      default:
        return ''
    }
  })

  // Closing tags and inline annotations ({% .lead %}, {% #id %}).
  body = body.replace(/\{%\s*\/[a-zA-Z-]+\s*%\}/g, '')
  body = body.replace(/\{%\s*[.#][^%]*%\}/g, '')

  // Relative links -> absolute site URLs.
  body = body.replace(/\]\((\/[^)\s]*)\)/g, (_, href) => `](${SITE_URL}${href})`)

  // Tidy whitespace left behind by removed tags (code blocks are still
  // placeholders here, so their contents are left exactly as written).
  body = body
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  body = dropEmptyHeadings(body)

  body = body.replace(/\u0000FENCE(\d+)\u0000/g, (_, i) => fences[Number(i)])

  const header = [`# ${title}`, '']
  if (description) header.push(`> ${description}`, '')
  header.push(`Source: ${SITE_URL}${urlPath === '/' ? '' : urlPath}`, '')
  return `${header.join('\n')}\n${body}\n`
}

/**
 * Remove headings whose only content was a tag that got dropped (e.g. a
 * "Playground" heading above an interactive widget), then remove the drop
 * markers. A heading that was empty in the source is left alone.
 */
function dropEmptyHeadings(body) {
  const lines = body.split('\n')
  const level = (line) => line.match(/^(#{1,6})\s/)?.[1].length || 0
  const keep = lines.map(() => true)
  for (let i = 0; i < lines.length; i++) {
    const l = level(lines[i])
    if (!l) continue
    let j = i + 1
    let sawDropped = false
    while (j < lines.length && !(level(lines[j]) && level(lines[j]) <= l)) {
      const text = lines[j].replaceAll(DROPPED, '')
      if (text.trim() !== '') break
      if (lines[j].includes(DROPPED)) sawDropped = true
      j++
    }
    const sectionEnded = j === lines.length || (level(lines[j]) && level(lines[j]) <= l)
    if (sectionEnded && sawDropped) keep[i] = false
  }
  return lines
    .filter((_, i) => keep[i])
    .join('\n')
    .replaceAll(DROPPED, '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const converted = new WeakMap()

/** Convert a collected page, caching the result so llms-full.txt files reuse it. */
export function pageToMarkdown(page) {
  if (!converted.has(page)) converted.set(page, markdocToMarkdown(page.content, page))
  return converted.get(page)
}
