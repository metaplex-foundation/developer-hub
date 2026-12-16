import { slugifyHeadingWithCounter } from '../../src/shared/slugifyHeading.js'
import { stripNonProse } from './source-files.mjs'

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

/**
 * Lists a page's headings with the ids `assignHeadingIds` in src/shared/usePage.js gives them. An
 * explicit `{% #id %}` annotation wins. Then h2/h3 claim their slug before h1 and h4-h6, in two passes.
 */
export function pageHeadings(source) {
  const headings = []
  stripNonProse(source).forEach((line, i) => {
    const match = /^(#{1,6})\s+(.*)$/.exec(line)
    if (!match) return
    const explicit = /\{%\s*#([^\s%]+)\s*%\}/.exec(match[2])
    headings.push({ line: i + 1, level: match[1].length, text: headingText(match[2]), id: explicit ? explicit[1] : null })
  })

  const slugify = slugifyHeadingWithCounter()
  for (const isTocPass of [true, false]) {
    for (const h of headings) {
      const isToc = h.level === 2 || h.level === 3
      if (h.id === null && isToc === isTocPass) h.id = slugify(h.text)
    }
  }
  return headings
}

export function decodeFragment(fragment) {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}
