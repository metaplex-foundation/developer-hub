/**
 * Audits every Markdown page in src/pages for Markdoc syntax errors.
 *
 * Fails on a tag that is opened and never closed, closed without being opened, or closed out of
 * order. The site still builds with such a page, but the content after the error renders in the
 * wrong place or not at all. An unclosed dialect-switcher hid the last three sections of a
 * Japanese page on production.
 *
 * Pages are tokenized with allowComments, as next.config.js configures the site, so tags inside
 * an HTML comment do not count.
 *
 * Zero tolerance: every error fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-markdoc-syntax.mjs         # audit, exit 1 on any error
 *   node scripts/audit-markdoc-syntax.mjs --json  # machine-readable report
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import Markdoc from '@markdoc/markdoc'

import { gitFiles } from './lib/source-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const asJson = process.argv.includes('--json')

const tokenizer = new Markdoc.Tokenizer({ allowComments: true })

const pages = gitFiles('src/pages').filter((file) => file.endsWith('.md')).sort()
const failures = pages.flatMap((file) => {
  const ast = Markdoc.parse(tokenizer.tokenize(fs.readFileSync(path.join(ROOT, file), 'utf8')))
  return [ast, ...ast.walk()].flatMap((node) =>
    (node.errors ?? []).map((error) => ({ file, line: (node.lines?.[0] ?? 0) + 1, message: error.message })),
  )
})

if (asJson) {
  console.log(JSON.stringify({ totals: { pages: pages.length, failing: failures.length }, failures }, null, 2))
} else {
  for (const f of failures) console.log(`${f.file}:${f.line}  ${f.message}`)
  console.log(`\n${pages.length} pages parsed, ${failures.length} Markdoc syntax errors.`)
}
process.exit(failures.length ? 1 : 0)
