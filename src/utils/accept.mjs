// Content negotiation for Markdown copies of docs pages. Used by
// src/middleware.js; tested in scripts/tests/accept.test.mjs.

/**
 * True when an Accept header prefers Markdown over HTML, e.g. an AI agent sending
 * `Accept: text/markdown`. Browsers send text/html first and never match.
 */
export function prefersMarkdown(accept = '') {
  accept = accept || ''
  if (!/text\/(markdown|x-markdown)/i.test(accept)) return false
  const types = accept.split(',').map((part) => {
    const [type, ...params] = part.trim().toLowerCase().split(';')
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='))
    return { type: type.trim(), q: q ? parseFloat(q.slice(2)) : 1 }
  })
  // Quality of a media type is taken from the most specific range that
  // matches it (RFC 9110 §12.5.1): exact type, then text/*, then */*.
  const quality = (mediaType) => {
    for (const range of [mediaType, 'text/*', '*/*']) {
      const matches = types.filter((t) => t.type === range)
      if (matches.length) return Math.max(...matches.map((t) => t.q))
    }
    return 0
  }
  const md = Math.max(
    ...types
      .filter((t) => t.type === 'text/markdown' || t.type === 'text/x-markdown')
      .map((t) => t.q),
  )
  const html = quality('text/html')
  return md > 0 && md >= html
}
