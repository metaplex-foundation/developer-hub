/**
 * Audits every reference to a file in public/ from code and stylesheets.
 *
 * The site is served under /docs (basePath in next.config.js). The browser requests a raw
 * reference such as url(/fonts/x.woff2) or src="/logo.png" from the domain root, outside /docs,
 * where it fails. So a reference to a public file must start with /docs. The exceptions are the
 * href of a <Link> and an href: property in a navigation config, because next/link adds /docs
 * itself. Markdown is not checked. The image and figure tags add the base path through Image.jsx
 * and Figure.jsx, and markdown image syntax in the docs uses full URLs.
 *
 * Zero tolerance: every failing reference fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-asset-paths.mjs         # audit, exit 1 on any failure
 *   node scripts/audit-asset-paths.mjs --json  # machine-readable report
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = path.join(ROOT, 'public')
const SOURCE_DIRS = [path.join(ROOT, 'src'), path.join(ROOT, 'markdoc')]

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

const publicFiles = new Set(listFiles(PUBLIC_DIR, () => true).map((file) => `/${path.relative(PUBLIC_DIR, file).replace(/\\/g, '/')}`))

const REFERENCE = /(["'`]|url\(\s*["']?)(\/[^"'`)\s?#]+)/g
const handledByNextLink = (before, line) => /\bhref\s*:\s*$/.test(before) || (/<Link\b/.test(line) && /\bhref\s*=\s*\{?\s*$/.test(before))

const failures = []
let checked = 0
for (const file of SOURCE_DIRS.flatMap((dir) => listFiles(dir, (name) => /\.(jsx?|mjs|css)$/.test(name))).sort()) {
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(REFERENCE)) {
      const reference = m[2]
      if (!publicFiles.has(reference) && !publicFiles.has(reference.replace(/^\/docs(?=\/)/, ''))) continue
      checked++
      if (reference.startsWith('/docs/') || handledByNextLink(line.slice(0, m.index + m[1].length - 1), line)) continue
      failures.push({ file: path.relative(ROOT, file), line: i + 1, reference, expected: `/docs${reference}` })
    }
  })
}

if (asJson) {
  console.log(JSON.stringify({ totals: { checked, failing: failures.length }, failures }, null, 2))
} else {
  for (const f of failures) console.log(`${f.file}:${f.line}  ${f.reference}  (use ${f.expected})`)
  console.log(`\n${checked} references to public files checked, ${failures.length} missing the /docs base path.`)
}
process.exit(failures.length ? 1 : 0)
