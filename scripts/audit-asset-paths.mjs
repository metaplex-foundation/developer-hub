/**
 * Audits every reference to a file in public/ from code and stylesheets.
 *
 * The site is served under /docs (basePath in next.config.js). The browser requests a raw
 * reference such as url(/fonts/x.woff2) or src="/logo.png" from the domain root, outside /docs,
 * where it fails. So a reference to a public file must start with /docs, and it must sit in CSS or
 * on a plain element. next/link adds /docs itself, so a public file linked through it would need
 * the opposite rule. Public files are not pages, so link them with a plain element.
 *
 * File lists come from git, so files that a build generates into public/ do not change the
 * verdict. src/examples is skipped, because readers copy those samples and the site never requests
 * their paths. Markdown is not checked. The image and figure tags add the base path through
 * Image.jsx and Figure.jsx, and markdown image syntax in the docs uses full URLs.
 *
 * Zero tolerance: every failing reference fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-asset-paths.mjs         # audit, exit 1 on any failure
 *   node scripts/audit-asset-paths.mjs --json  # machine-readable report
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE_PATH = '/docs'

const asJson = process.argv.includes('--json')

/** Tracked files still on disk, plus untracked files that .gitignore does not exclude. */
function gitFiles(...pathspecs) {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...pathspecs]
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && fs.existsSync(path.join(ROOT, file)))
}

const publicFiles = new Set(gitFiles('public').map((file) => file.slice('public'.length)))
const sources = gitFiles('src', 'markdoc')
  .filter((file) => /\.(c?m?jsx?|tsx?|s?css)$/.test(file) && !file.startsWith('src/examples/'))
  .sort()

const REFERENCE = /(?:["'`]|url\(\s*["']?)(\/[^"'`)\s?#]+)/g

const failures = []
let checked = 0
for (const file of sources) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8')
  // The whole file, not line by line, so a url( whose argument sits on the next line still counts.
  for (const match of source.matchAll(REFERENCE)) {
    const reference = match[1]
    const withoutBase = reference.startsWith(`${BASE_PATH}/`) ? reference.slice(BASE_PATH.length) : reference
    if (!publicFiles.has(withoutBase)) continue
    checked++
    if (withoutBase !== reference) continue
    const line = source.slice(0, match.index + match[0].length).split('\n').length
    failures.push({ file, line, reference, expected: `${BASE_PATH}${reference}` })
  }
}

if (asJson) {
  console.log(JSON.stringify({ totals: { checked, failing: failures.length }, failures }, null, 2))
} else {
  for (const f of failures) console.log(`${f.file}:${f.line}  ${f.reference}  (use ${f.expected} in CSS or on a plain element)`)
  console.log(`\n${checked} references to public files checked, ${failures.length} missing the ${BASE_PATH} base path.`)
}
process.exit(failures.length ? 1 : 0)
