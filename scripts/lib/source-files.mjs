import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

/** Lists every .md file under dir, recursively. */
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

/**
 * Lists tracked files still on disk, plus untracked files that .gitignore does not exclude, as
 * paths relative to the repository root. Files that a build generates, such as the Markdown
 * copies in public/, are left out, so a check gives the same answer on a clean tree and on a
 * built one.
 */
export function gitFiles(...pathspecs) {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...pathspecs]
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && fs.existsSync(path.join(ROOT, file)))
}

/** Maps a page file under src/pages to its URL: en/smart-contracts/core/index.md -> /smart-contracts/core, ja/x.md -> /ja/x. */
export function pageUrlPath(pathUnderPages) {
  const parts = pathUnderPages.replace(/\\/g, '/').replace(/\.(md|jsx?)$/, '').split('/')
  // English pages live in src/pages/en but are served from the root.
  if (parts[0] === 'en') parts.shift()
  if (parts.at(-1) === 'index') parts.pop()
  return `/${parts.join('/')}`
}

/**
 * Blanks out frontmatter and fenced code blocks so neither is parsed as
 * content. Lines are blanked rather than removed so reported line numbers still
 * match the original file.
 */
export function stripNonProse(source) {
  const lines = source.split('\n')
  let inFrontmatter = lines[0]?.trim() === '---'

  let fence = null // { char, length } of the delimiter that opened the block

  const prose = lines.map((line, i) => {
    if (inFrontmatter) {
      if (i > 0 && line.trim() === '---') inFrontmatter = false
      return ''
    }
    const m = /^\s*(`{3,}|~{3,})(.*)$/.exec(line)
    if (m) {
      const char = m[1][0]
      const length = m[1].length
      if (!fence) {
        fence = { char, length }
        return ''
      }
      // A ``` inside a ~~~ block is literal text, and so is a fence line with an info string.
      if (char === fence.char && length >= fence.length && m[2].trim() === '') fence = null
      return ''
    }
    return fence ? '' : line
  })
  // next.config.js turns on Markdoc's allowComments, so <!-- --> hides what it wraps, up to the
  // end of the page when it is never closed.
  return prose
    .join('\n')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, (comment) => comment.replace(/[^\n]/g, ''))
    .split('\n')
}
