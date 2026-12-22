/**
 * Audits that every Markdown page exists in all of en, ja, ko and zh.
 *
 * Every page emits hreflang links to all four locales, so a page missing from one locale, or one
 * that a locale has and English lacks, is a link that returns 404. File names are compared, not
 * content. File lists come from git.
 *
 * Zero tolerance: every gap fails the audit, and there is no allowlist.
 *
 * Usage:
 *   node scripts/audit-translation-parity.mjs         # audit, exit 1 on any gap
 *   node scripts/audit-translation-parity.mjs --json  # machine-readable report
 */

import { pathToFileURL } from 'node:url'

import { gitFiles } from './lib/source-files.mjs'

const LOCALES = ['en', 'ja', 'ko', 'zh']

/** Gaps between English and each translated locale, given page files relative to src/pages. */
export function parityGaps(pageFiles) {
  const pages = Object.fromEntries(LOCALES.map((locale) => [locale, new Set()]))
  for (const file of pageFiles) {
    const [locale, ...rest] = file.split('/')
    if (file.endsWith('.md') && pages[locale]) pages[locale].add(rest.join('/'))
  }
  return LOCALES.slice(1).flatMap((locale) => [
    ...[...pages.en].filter((page) => !pages[locale].has(page)).map((page) => ({ file: `${locale}/${page}`, problem: `is missing (en/${page} exists)` })),
    ...[...pages[locale]].filter((page) => !pages.en.has(page)).map((page) => ({ file: `${locale}/${page}`, problem: 'has no en page' })),
  ])
}

function main() {
  const files = gitFiles('src/pages').map((file) => file.slice('src/pages/'.length))
  const gaps = parityGaps(files)
  const englishPages = files.filter((file) => file.startsWith('en/') && file.endsWith('.md')).length
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ totals: { englishPages, failing: gaps.length }, failures: gaps }, null, 2))
  } else {
    for (const gap of gaps) console.log(`src/pages/${gap.file}  ${gap.problem}`)
    console.log(`\n${englishPages} English pages checked against ja, ko and zh, ${gaps.length} parity gaps.`)
  }
  process.exitCode = gaps.length ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
