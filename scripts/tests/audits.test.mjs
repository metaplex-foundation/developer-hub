import { test } from 'node:test'
import assert from 'node:assert/strict'

import { codeReferences, markdownImages } from '../audit-asset-paths.mjs'
import { markdocErrors } from '../audit-markdoc-syntax.mjs'
import { parityGaps } from '../audit-translation-parity.mjs'

const publicFiles = new Set(['/fonts/lexend.woff2', '/metaplex-logo-white.png', '/favicon.png'])
const failing = (references) => references.filter((r) => r.failing).map((r) => [r.line, r.reference])

test('a CSS url() to a public file without /docs fails, as the Lexend font did', () => {
  assert.deepEqual(failing(codeReferences("src: url('/fonts/lexend.woff2') format('woff2');", publicFiles)), [[1, '/fonts/lexend.woff2']])
  assert.deepEqual(failing(codeReferences("src: url('/docs/fonts/lexend.woff2') format('woff2');", publicFiles)), [])
})

test('a url() whose path sits on a later line fails at the line of the path', () => {
  const css = '@font-face {\n  src: url(\n    /fonts/lexend.woff2\n  );\n}\n'
  assert.deepEqual(failing(codeReferences(css, publicFiles)), [[3, '/fonts/lexend.woff2']])
})

test('a public file in a raw <img> or in next/link fails, and the hint warns about next/link', () => {
  assert.deepEqual(failing(codeReferences('<img src="/metaplex-logo-white.png" />', publicFiles)), [[1, '/metaplex-logo-white.png']])
  const [link] = codeReferences('<Link href="/favicon.png">x</Link>', publicFiles)
  assert.equal(link.failing, true)
  assert.match(link.hint, /next\/link would add \/docs again/)
})

test('a public file in a template literal fails like any other string', () => {
  assert.deepEqual(failing(codeReferences('const font = `/fonts/lexend.woff2`', publicFiles)), [[1, '/fonts/lexend.woff2']])
})

test('paths that name no public file are not references', () => {
  assert.deepEqual(codeReferences('<Link href="/smart-contracts/core">Core</Link>', publicFiles), [])
})

test('a root-relative Markdown image needs /docs and a public file', () => {
  assert.deepEqual(failing(markdownImages('![logo](/metaplex-logo-white.png)\n', publicFiles)), [[1, '/metaplex-logo-white.png']])
  assert.deepEqual(failing(markdownImages('![logo](/docs/metaplex-logo-white.png)\n', publicFiles)), [])
  assert.deepEqual(failing(markdownImages('![logo](/docs/missing.png)\n', publicFiles)), [[1, '/docs/missing.png']])
})

test('absolute Markdown images and images inside HTML comments are not checked', () => {
  assert.deepEqual(markdownImages('![logo](https://example.com/logo.png)\n', publicFiles), [])
  assert.deepEqual(markdownImages('<!-- ![logo](/metaplex-logo-white.png) -->\n', publicFiles), [])
})

test('Markdoc tags that are left open, closed twice or closed out of order fail', () => {
  assert.deepEqual(markdocErrors('{% dialect-switcher title="x" %}\n{% dialect title="JS" id="js" %}\ncode\n{% /dialect %}\n\n## Notes\n'), [
    { line: 1, message: '{% dialect-switcher %} is opened but never closed' },
  ])
  assert.deepEqual(markdocErrors('{% totem %}\ntext\n{% /totem %}\n{% /totem %}\n'), [{ line: 4, message: '{% /totem %} closes a tag that is not open' }])
  const swapped = '{% totem %}\n{% totem-accordion title="x" %}\ncode\n{% /totem %}\n{% /totem-accordion %}\n'
  assert.ok(markdocErrors(swapped).length > 0)
})

test('balanced Markdoc and tags inside HTML comments pass', () => {
  assert.deepEqual(markdocErrors('{% totem %}\n{% totem-accordion title="x" %}\ncode\n{% /totem-accordion %}\n{% /totem %}\n'), [])
  assert.deepEqual(markdocErrors('<!-- {% dialect-switcher title="x" %} -->\ntext\n'), [])
})

test('a page missing from a locale, or present only in a locale, is a parity gap', () => {
  const pages = ['en/a.md', 'ja/a.md', 'ko/a.md', 'zh/a.md']
  assert.deepEqual(parityGaps(pages), [])
  assert.deepEqual(parityGaps(pages.filter((page) => page !== 'ja/a.md')), [{ file: 'ja/a.md', problem: 'is missing (en/a.md exists)' }])
  assert.deepEqual(parityGaps([...pages, 'zh/b.md']), [{ file: 'zh/b.md', problem: 'has no en page' }])
})

test('pages that are not Markdown are outside the parity check', () => {
  assert.deepEqual(parityGaps(['en/a.md', 'ja/a.md', 'ko/a.md', 'zh/a.md', 'en/code-viewer.jsx']), [])
})
