#!/usr/bin/env node
/**
 * Audits every in-page heading anchor across src/pages.
 *
 * Fails when a heading renders with an empty or duplicate id, or when an
 * authored in-page link (`](#some-anchor)`) points at a heading that does not
 * exist. CJK headings used to produce empty ids silently, which broke the TOC
 * and every jump link on 91% of localized pages without failing any build.
 *
 * Zero tolerance: empty ids, duplicate ids and broken in-page links all fail,
 * and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-heading-anchors.mjs         # audit, exit 1 on any failure
 *   node scripts/audit-heading-anchors.mjs --json  # machine-readable report
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { slugifyHeadingWithCounter } from '../src/shared/slugifyHeading.js'
import { getMarkdownFiles, stripNonProse } from './lib/source-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PAGES_DIR = path.join(ROOT, 'src', 'pages')

const asJson = process.argv.includes('--json')

/** Removes inline markdown/markdoc decoration so heading text matches render. */
function headingText(raw) {
  return raw
    .replace(/\{%\s*#[^%]*%\}/g, '') // explicit anchor annotation
    .replace(/\{%[^%]*%\}/g, '') // any other inline markdoc tag
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .trim()
}

const results = []

for (const file of getMarkdownFiles(PAGES_DIR).sort()) {
  const rel = path.relative(ROOT, file)
  const lines = stripNonProse(fs.readFileSync(file, 'utf8'))

  const slugify = slugifyHeadingWithCounter()
  const ids = new Map() // id -> first line number
  const empty = []
  const duplicates = []

  // Collect first, then assign in the same two passes as `assignHeadingIds`
  // in src/shared/usePage.js: h2/h3 claim their slug before h1 and h4-h6, so
  // the audit models exactly what the site renders.
  const headings = []
  lines.forEach((line, i) => {
    const match = /^(#{1,6})\s+(.*)$/.exec(line)
    if (!match) return
    const explicit = /\{%\s*#([^\s%]+)\s*%\}/.exec(match[2])
    headings.push({
      line: i + 1,
      level: match[1].length,
      text: headingText(match[2]),
      explicit: explicit ? explicit[1] : null,
    })
  })

  const assigned = new Map() // heading -> id
  for (const h of headings) {
    if (h.explicit) assigned.set(h, h.explicit)
  }
  for (const isTocPass of [true, false]) {
    for (const h of headings) {
      if (assigned.has(h)) continue
      const isToc = h.level === 2 || h.level === 3
      if (isTocPass !== isToc) continue
      assigned.set(h, slugify(h.text))
    }
  }

  for (const h of headings) {
    const id = assigned.get(h)
    if (!id) empty.push({ line: h.line, text: h.text })
    else if (ids.has(id)) duplicates.push({ line: h.line, id, text: h.text })
    else ids.set(id, h.line)
  }

  // Authored in-page links. Ignore cross-page links that happen to have a hash.
  const broken = []
  const linkRe = /\]\(#([^)\s]+)\)/g
  lines.forEach((line, i) => {
    let m
    while ((m = linkRe.exec(line)) !== null) {
      // A link like `](#rate%off)` is malformed but must not kill the run.
      let anchor
      try {
        anchor = decodeURIComponent(m[1])
      } catch {
        anchor = m[1]
      }
      if (!ids.has(anchor)) broken.push({ line: i + 1, anchor })
    }
  })

  if (empty.length || duplicates.length || broken.length) {
    results.push({ file: rel, empty, duplicates, broken })
  }
}

const totals = results.reduce(
  (acc, r) => ({
    empty: acc.empty + r.empty.length,
    duplicates: acc.duplicates + r.duplicates.length,
    broken: acc.broken + r.broken.length,
  }),
  { empty: 0, duplicates: 0, broken: 0 }
)

if (asJson) {
  console.log(JSON.stringify({ totals, files: results }, null, 2))
} else {
  for (const r of results) {
    const lines = []
    for (const e of r.empty) lines.push(`  :${e.line} empty id for heading "${e.text}"`)
    for (const d of r.duplicates) lines.push(`  :${d.line} duplicate id "${d.id}" ("${d.text}")`)
    for (const b of r.broken) lines.push(`  :${b.line} link to #${b.anchor} matches no heading`)
    if (lines.length) console.log(`\n${r.file}\n${lines.join('\n')}`)
  }
  console.log(
    `\n${totals.empty} empty id(s), ${totals.duplicates} duplicate id(s), ` +
      `${totals.broken} broken in-page link(s).`
  )
}

const failed = totals.empty + totals.duplicates + totals.broken
if (failed > 0 && !asJson) {
  console.error('\nFAIL: fix the problems above.')
}
process.exit(failed > 0 ? 1 : 0)
