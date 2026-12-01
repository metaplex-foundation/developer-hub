#!/usr/bin/env node

/**
 * Generate a Markdown copy of every English docs page for AI agents.
 *
 * Each page is written to public/<url-path>.md, so
 *   https://www.metaplex.com/docs/smart-contracts/core/create-asset
 * has a Markdown twin at
 *   https://www.metaplex.com/docs/smart-contracts/core/create-asset.md
 * The docs home is public/index.md. src/middleware.js also serves these files
 * for page URLs requested with `Accept: text/markdown`.
 *
 * Output is build-generated and gitignored. A manifest of written files lives in
 * public/.markdown-pages.json so the next run can remove stale pages.
 *
 * Usage:
 *   node scripts/generate-markdown-pages.mjs
 */

import fs from 'fs'
import path from 'path'
import { PUBLIC_DIR, SITE_URL, collectPages, conversionReport, pageToMarkdown } from './lib/markdown-export.mjs'

const MANIFEST = path.join(PUBLIC_DIR, '.markdown-pages.json')

/**
 * True when an existing file was written by this script: every generated page
 * has a `Source: <site url>` line in its header.
 */
function isGenerated(file) {
  try {
    const head = fs.readFileSync(file, 'utf-8').split('\n', 8)
    return head.some((line) => line.startsWith(`Source: ${SITE_URL}`))
  } catch {
    return false
  }
}

function findGeneratedFiles(dir = PUBLIC_DIR) {
  const found = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) found.push(...findGeneratedFiles(full))
    else if (entry.name.endsWith('.md') && isGenerated(full)) {
      found.push(path.relative(PUBLIC_DIR, full).replace(/\\/g, '/'))
    }
  }
  return found
}

/**
 * Paths written by the previous run. If the manifest is missing or corrupt
 * (e.g. an interrupted run), recover them from the files' Source headers so
 * stale pages can still be cleaned up; hand-written files have no such header.
 */
function readPreviousOutputs() {
  try {
    return new Set(JSON.parse(fs.readFileSync(MANIFEST, 'utf-8')))
  } catch {
    return new Set(findGeneratedFiles())
  }
}

function main() {
  console.log('Generating Markdown pages...')

  const previous = readPreviousOutputs()
  const pages = collectPages()
  const written = []
  for (const page of pages) {
    const rel = page.markdownPath.slice(1)
    const out = path.join(PUBLIC_DIR, rel)
    if (!previous.has(rel) && fs.existsSync(out)) {
      console.warn(`Warning: ${rel} already exists in public/ and is not generated; skipping`)
      continue
    }
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out, pageToMarkdown(page), 'utf-8')
    written.push(rel)
  }

  // Only after every page is written, remove pages from the previous run that
  // no longer exist (renamed or deleted), so a failed run leaves the old tree.
  const current = new Set(written)
  for (const rel of previous) {
    if (!current.has(rel)) fs.rmSync(path.join(PUBLIC_DIR, rel), { force: true })
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(written.sort(), null, 2), 'utf-8')
  console.log(`Wrote ${written.length} Markdown pages to public/`)

  const dropped = [...conversionReport.dropped].sort((a, b) => b[1] - a[1])
  if (dropped.length) {
    console.log(`Tags with no Markdown rendering (dropped): ${dropped.map(([n, c]) => `${n} ×${c}`).join(', ')}`)
  }
  for (const message of conversionReport.warnings) console.warn(`Warning: ${message}`)
}

main()
