import fs from 'node:fs'
import path from 'node:path'

/** Lists every .md file under dir, recursively. */
export function walkMarkdown(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkMarkdown(full))
    else if (entry.name.endsWith('.md')) out.push(full)
  }
  return out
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

  return lines.map((line, i) => {
    if (inFrontmatter) {
      if (i > 0 && line.trim() === '---') inFrontmatter = false
      return ''
    }
    const m = /^\s*(`{3,}|~{3,})/.exec(line)
    if (m) {
      const char = m[1][0]
      const length = m[1].length
      if (!fence) {
        fence = { char, length }
        return ''
      }
      // A ``` inside a ~~~ block is literal text, not a closing delimiter.
      if (char === fence.char && length >= fence.length) fence = null
      return ''
    }
    return fence ? '' : line
  })
}
