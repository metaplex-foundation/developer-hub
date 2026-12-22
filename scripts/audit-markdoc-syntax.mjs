/**
 * Audits every Markdown page in src/pages for Markdoc syntax errors.
 *
 * Fails on a tag that is opened and never closed, closed without being opened, or closed out of
 * order. The site still builds with such a page, but the content after the error renders in the
 * wrong place or not at all. An unclosed dialect-switcher hid the last three sections of a
 * Japanese page on production.
 *
 * Pages are tokenized with allowComments, as next.config.js configures the site, so tags inside
 * an HTML comment do not count. Tag names are not checked against the site's schema.
 *
 * Zero tolerance: every error fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-markdoc-syntax.mjs         # audit, exit 1 on any error
 *   node scripts/audit-markdoc-syntax.mjs --json  # machine-readable report
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import Markdoc from '@markdoc/markdoc'

import { gitFiles } from './lib/source-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tokenizer = new Markdoc.Tokenizer({ allowComments: true })

const MESSAGES = {
  'missing-closing': (tag) => `{% ${tag} %} is opened but never closed`,
  'missing-opening': (tag) => `{% /${tag} %} closes a tag that is not open`,
}

/** Markdoc's parse errors in one page, with the line and the tag each one belongs to. */
export function markdocErrors(source) {
  const ast = Markdoc.parse(tokenizer.tokenize(source))
  return [ast, ...ast.walk()].flatMap((node) =>
    (node.errors ?? []).map((error) => ({
      line: (node.lines?.[0] ?? 0) + 1,
      message: node.tag && MESSAGES[error.id] ? MESSAGES[error.id](node.tag) : error.message,
    })),
  )
}

function main() {
  const pages = gitFiles('src/pages').filter((file) => file.endsWith('.md')).sort()
  const failures = pages.flatMap((file) =>
    markdocErrors(fs.readFileSync(path.join(ROOT, file), 'utf8')).map((error) => ({ file, ...error })),
  )
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ totals: { pages: pages.length, failing: failures.length }, failures }, null, 2))
  } else {
    for (const f of failures) console.log(`${f.file}:${f.line}  ${f.message}`)
    console.log(`\n${pages.length} pages parsed, ${failures.length} Markdoc syntax errors.`)
  }
  process.exitCode = failures.length ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
