import { test } from 'node:test'
import assert from 'node:assert/strict'

import { resolveLink } from '../audit-internal-links.mjs'
import { stripNonProse } from '../lib/source-files.mjs'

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

test('on an English page, root-relative links pass through, and external, in-page and mail links are ignored', () => {
  assert.deepEqual(resolveLink('/smart-contracts/core#summary', '/a'), { link: '/smart-contracts/core#summary' })
  for (const target of ['https://github.com/metaplex-foundation', 'mailto:a@b.c', '#summary', '//cdn.example.com/x.js']) {
    assert.equal(resolveLink(target, '/a'), null, target)
  }
})

test('on a translated page, a root-relative link opens the page in that language', () => {
  assert.deepEqual(resolveLink('/smart-contracts/core#summary', '/ja/agents'), { link: '/ja/smart-contracts/core#summary' })
  assert.deepEqual(resolveLink('/x?tab=js#y', '/ko/a/b'), { link: '/ko/x?tab=js#y' })
  assert.deepEqual(resolveLink('/x', '/zh'), { link: '/zh/x' })
  assert.deepEqual(resolveLink('/', '/ja/a'), { link: '/ja' })
})

test('on a translated page, a link that names a locale keeps it, and /en opens the English page', () => {
  assert.deepEqual(resolveLink('/ja/smart-contracts/core', '/ja/a'), { link: '/ja/smart-contracts/core' })
  assert.deepEqual(resolveLink('/ko/x#y', '/ja/a'), { link: '/ko/x#y' })
  assert.deepEqual(resolveLink('/en/smart-contracts/core#summary', '/ja/a'), { link: '/smart-contracts/core#summary' })
  assert.deepEqual(resolveLink('/en#y', '/zh/a'), { link: '/#y' })
  assert.deepEqual(resolveLink('/en', '/ko/a'), { link: '/' })
})

test('on a translated page, relative links resolve in the page language, and in-page and external links are ignored', () => {
  assert.deepEqual(resolveLink('helpers#gpa-builders', '/ja/dev-tools/umi/accounts'), { link: '/ja/dev-tools/umi/helpers#gpa-builders' })
  assert.deepEqual(resolveLink('../core', '/ko/smart-contracts/bubblegum/fetch'), { link: '/ko/smart-contracts/core' })
  for (const target of ['https://github.com/metaplex-foundation', 'mailto:a@b.c', '#summary', '//cdn.example.com/x.js', '//localhost/x']) {
    assert.equal(resolveLink(target, '/zh/a'), null, target)
  }
})

test('on a translated page, a path that names a file is checked as written', () => {
  assert.deepEqual(resolveLink('/docs/assets/banners/x.png', '/ja/a'), { link: '/docs/assets/banners/x.png' })
  assert.deepEqual(resolveLink('/llms.txt', '/zh/a'), { link: '/llms.txt' })
})

test('on an English page, /en loses its prefix, and a path that starts with the letters of a locale is still English', () => {
  assert.deepEqual(resolveLink('/en/smart-contracts/core#summary', '/a'), { link: '/smart-contracts/core#summary' })
  assert.deepEqual(resolveLink('/x', '/kotlin'), { link: '/x' })
})

test('an absolute link to our own docs is a problem, on every host it has used', () => {
  for (const target of ['https://www.metaplex.com/docs/smart-contracts/core', 'https://metaplex.com/docs', 'https://docs.metaplex.com/core/overview', 'https://developers.metaplex.com/token-metadata']) {
    assert.match(resolveLink(target, '/a').problem, /absolute link to our own docs/, target)
  }
  assert.equal(resolveLink('https://www.metaplex.com/', '/a'), null)
  assert.equal(resolveLink('https://www.metaplex.com/docsify', '/a'), null)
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
