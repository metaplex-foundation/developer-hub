/**
 * Audits references to files in public/, which the browser must request under the /docs base path.
 *
 * The site is served under /docs (basePath in next.config.js). A reference such as
 * url(/fonts/x.woff2) or src="/logo.png" makes the browser request the file from the domain root,
 * outside /docs, where it fails. Two kinds of reference are checked.
 *
 * - In code and stylesheets under src and markdoc, a string literal or CSS url() that starts with
 *   a public file's path must start with /docs. Link public files with a plain <a> or <img>, never
 *   with next/link, which adds /docs a second time.
 * - In Markdown pages, an image whose src is root-relative must start with /docs and name a public
 *   file, because Markdoc's default image node renders src as written.
 *
 * Some references cannot be read. A path after an interpolation, such as `${basePath}/x.png`, or
 * one built by concatenation is not seen. A path ends at whitespace, and no file in public/ has
 * whitespace in its name. src/examples is skipped, because readers copy those samples and the site
 * never requests their paths. File lists come from git, so files that a build generates into
 * public/ do not change the verdict.
 *
 * Zero tolerance: every failing reference fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-asset-paths.mjs         # audit, exit 1 on any failure
 *   node scripts/audit-asset-paths.mjs --json  # machine-readable report
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import Markdoc from '@markdoc/markdoc'

import { gitFiles } from './lib/source-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE_PATH = '/docs'
const REFERENCE = /(?:["'`]|url\(\s*["']?)(\/[^"'`)\s?#]+)/g
const tokenizer = new Markdoc.Tokenizer({ allowComments: true })

const withoutBase = (reference) => (reference.startsWith(`${BASE_PATH}/`) ? reference.slice(BASE_PATH.length) : null)

/** Literals in code or CSS that name a public file. A failing one lacks the base path. */
export function codeReferences(source, publicFiles) {
  return [...source.matchAll(REFERENCE)].flatMap((match) => {
    const reference = match[1]
    const file = withoutBase(reference) ?? reference
    if (!publicFiles.has(file)) return []
    const line = source.slice(0, match.index + match[0].length).split('\n').length
    const failing = file === reference
    return [{ line, reference, failing, hint: `use ${BASE_PATH}${reference} in CSS or on a plain element; next/link would add ${BASE_PATH} again` }]
  })
}

/** Markdown images with a root-relative src. A failing one lacks the base path or names no public file. */
export function markdownImages(source, publicFiles) {
  return [...Markdoc.parse(tokenizer.tokenize(source)).walk()]
    .filter((node) => node.type === 'image' && /^\/(?!\/)/.test(node.attributes.src ?? ''))
    .map((node) => {
      const reference = node.attributes.src
      const file = withoutBase(reference)?.split(/[?#]/)[0]
      const failing = !file || !publicFiles.has(file)
      return { line: (node.lines?.[0] ?? 0) + 1, reference, failing, hint: `a Markdown image needs ${BASE_PATH} and a file in public/` }
    })
}

function main() {
  const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
  const publicFiles = new Set(gitFiles('public').map((file) => file.slice('public'.length)))
  const code = gitFiles('src', 'markdoc')
    .filter((file) => /\.(c?m?jsx?|tsx?|s?css)$/.test(file) && !file.startsWith('src/examples/'))
    .sort()
    .flatMap((file) => codeReferences(read(file), publicFiles).map((reference) => ({ file, ...reference })))
  const images = gitFiles('src/pages')
    .filter((file) => file.endsWith('.md'))
    .sort()
    .flatMap((file) => markdownImages(read(file), publicFiles).map((reference) => ({ file, ...reference })))
  const failures = [...code, ...images].filter((reference) => reference.failing)

  if (process.argv.includes('--json')) {
    const totals = { codeReferences: code.length, markdownImages: images.length, failing: failures.length }
    console.log(JSON.stringify({ totals, failures }, null, 2))
  } else {
    for (const f of failures) console.log(`${f.file}:${f.line}  ${f.reference}  (${f.hint})`)
    console.log(
      `\n${code.length} references to public files and ${images.length} root-relative Markdown images checked, ` +
        `${failures.length} missing the ${BASE_PATH} base path.`,
    )
  }
  process.exitCode = failures.length ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
