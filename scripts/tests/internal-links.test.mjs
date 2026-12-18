import { test } from 'node:test'
import assert from 'node:assert/strict'

import { markdownLinks, resolveLink, sameLocalePage } from '../audit-internal-links.mjs'
import { stripNonProse } from '../lib/source-files.mjs'

const pages = new Set(['/', '/ja', '/ko', '/smart-contracts/core', '/ja/smart-contracts/core', '/ko/smart-contracts/core', '/zh/smart-contracts/core', '/only-english'])

test('a relative link resolves against the page URL, as the browser does', () => {
  assert.deepEqual(resolveLink('helpers#gpa-builders', '/dev-tools/umi/accounts'), { link: '/dev-tools/umi/helpers#gpa-builders' })
  assert.deepEqual(resolveLink('../core', '/smart-contracts/bubblegum/fetch'), { link: '/smart-contracts/core' })
})

test('on an index page, a relative link resolves beside the page, because its URL has no trailing slash', () => {
  assert.deepEqual(resolveLink('helpers', '/dev-tools/umi'), { link: '/dev-tools/helpers' })
})

test('a relative link that climbs out of /docs is a problem', () => {
  assert.deepEqual(resolveLink('../../x', '/a'), { problem: 'resolves outside /docs' })
})

test('root-relative links pass through, and external, in-page and mail links are ignored', () => {
  assert.deepEqual(resolveLink('/smart-contracts/core#summary', '/a'), { link: '/smart-contracts/core#summary' })
  for (const target of ['https://github.com/metaplex-foundation', 'mailto:a@b.c', '#summary', '//cdn.example.com/x.js']) {
    assert.equal(resolveLink(target, '/a'), null, target)
  }
})

test('an absolute link to our own docs is a problem, on every host it has used', () => {
  for (const target of ['https://www.metaplex.com/docs/smart-contracts/core', 'https://metaplex.com/docs', 'https://docs.metaplex.com/core/overview', 'https://developers.metaplex.com/token-metadata']) {
    assert.match(resolveLink(target, '/a').problem, /absolute link to our own docs/, target)
  }
  assert.equal(resolveLink('https://www.metaplex.com/', '/a'), null)
  assert.equal(resolveLink('https://www.metaplex.com/docsify', '/a'), null)
})

test('on a translated page, a link to a page that exists in its locale must name that page', () => {
  assert.equal(sameLocalePage('/smart-contracts/core', '/ja/smart-contracts/bubblegum', pages), '/ja/smart-contracts/core')
  assert.equal(sameLocalePage('/smart-contracts/core', '/zh/smart-contracts/bubblegum', pages), '/zh/smart-contracts/core')
  assert.equal(sameLocalePage('/', '/ko/smart-contracts/core', pages), '/ko')
  assert.equal(sameLocalePage('/ko/smart-contracts/core', '/ja/smart-contracts/bubblegum', pages), '/ja/smart-contracts/core')
})

test('a link may leave the locale for a page with no translation, and English pages may link anywhere', () => {
  assert.equal(sameLocalePage('/ja/smart-contracts/core', '/ja/smart-contracts/bubblegum', pages), null)
  assert.equal(sameLocalePage('/only-english', '/ja/smart-contracts/bubblegum', pages), null)
  assert.equal(sameLocalePage('/smart-contracts/core', '/smart-contracts/bubblegum', pages), null)
  assert.equal(sameLocalePage('/smart-contracts/core', '/kotlin', pages), null)
})

test('a translated page may link its own English version, but no other English page and no other translation', () => {
  assert.equal(sameLocalePage('/smart-contracts/core', '/ja/smart-contracts/core', pages), null)
  assert.equal(sameLocalePage('/', '/ko', pages), null)
  assert.equal(sameLocalePage('/smart-contracts/core', '/ja', pages), '/ja/smart-contracts/core')
  assert.equal(sameLocalePage('/ko/smart-contracts/core', '/ja/smart-contracts/core', pages), '/ja/smart-contracts/core')
})

test('on a translated page, the rule reaches Markdown links and Markdoc hrefs, whatever follows the path', () => {
  const source = [
    '[a](/smart-contracts/core#summary)',
    '{% quick-link title="t" href="/smart-contracts/core/" /%}',
    '[b](/smart-contracts/core?x=1) and `[in code](/smart-contracts/core)`',
    '[own](/smart-contracts/bubblegum#summary) [same](/ja/smart-contracts/core)',
  ].join('\n')
  const links = markdownLinks('src/pages/ja/smart-contracts/bubblegum.md', '/ja/smart-contracts/bubblegum', source, new Set([...pages, '/ja/smart-contracts/bubblegum']))
  assert.deepEqual(links.map((link) => [link.line, link.problem ?? null, link.use ?? null]), [
    [1, "outside the page's locale", '/ja/smart-contracts/core'],
    [2, "outside the page's locale", '/ja/smart-contracts/core'],
    [3, "outside the page's locale", '/ja/smart-contracts/core'],
    [4, null, null],
    [4, null, null],
  ])
})

test('HTML comments are hidden, single-line, inline, multi-line and unclosed, and line numbers hold', () => {
  const source = 'a <!-- [x](/old) --> b\n<!--\n[y](/old)\n-->\nc\n<!-- never closed\n[z](/old)\n'
  const prose = stripNonProse(source)
  assert.equal(prose.length, source.split('\n').length)
  assert.equal(prose.join('\n').includes('/old'), false)
  assert.equal(prose[0].replace(/\s+/g, ' '), 'a b')
  assert.equal(prose[4], 'c')
})

test('a fence line with an info string stays inside the open code block', () => {
  const prose = stripNonProse('```\ncode\n```bash\nstill code\n```\nprose\n')
  assert.deepEqual(prose, ['', '', '', '', '', 'prose', ''])
})
