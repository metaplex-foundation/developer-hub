import { test } from 'node:test'
import assert from 'node:assert/strict'

import { docsLinkHref, localizeDocsHref } from '../../src/config/languages.js'

const TRANSLATED = ['ja', 'ko', 'zh']
const EVERY_LOCALE = ['en', ...TRANSLATED]

test('an href that is not root-relative stays as written, on every page', () => {
  for (const href of ['#summary', 'helpers#gpa-builders', '../core', 'https://github.com/metaplex-foundation', 'mailto:a@b.c', '//cdn.example.com/x.js', '//localhost/x']) {
    for (const locale of EVERY_LOCALE) assert.equal(localizeDocsHref(href, locale), href, `${href} on ${locale}`)
  }
})

test('/en names the English page and loses the prefix on every page, keeping its query and fragment', () => {
  const cases = [
    ['/en/smart-contracts/core#summary', '/smart-contracts/core#summary'],
    ['/en/x?tab=js#y', '/x?tab=js#y'],
    ['/en#y', '/#y'],
    ['/en?tab=js', '/?tab=js'],
    ['/en', '/'],
    ['/en/', '/'],
  ]
  for (const [href, expected] of cases) {
    for (const locale of EVERY_LOCALE) assert.equal(localizeDocsHref(href, locale), expected, `${href} on ${locale}`)
  }
})

test('/en followed by a doubled slash names an English page, not another host', () => {
  for (const locale of EVERY_LOCALE) assert.equal(localizeDocsHref('/en//cdn.example.com/x', locale), '/cdn.example.com/x', locale)
})

test('an href that names a translated locale stays as written, on every page', () => {
  for (const href of ['/ja', '/ja/smart-contracts/core#概要', '/ko/x?tab=js', '/zh#y']) {
    for (const locale of EVERY_LOCALE) assert.equal(localizeDocsHref(href, locale), href, `${href} on ${locale}`)
  }
})

test('on an English page, every other root-relative href stays as written', () => {
  for (const href of ['/', '/#y', '/?tab=js', '/smart-contracts/core#summary', '/x?tab=js#y']) {
    assert.equal(localizeDocsHref(href, 'en'), href)
  }
})

test('on a translated page, every other root-relative href gains the page locale and keeps its query and fragment', () => {
  for (const locale of TRANSLATED) {
    assert.equal(localizeDocsHref('/smart-contracts/core#summary', locale), `/${locale}/smart-contracts/core#summary`)
    assert.equal(localizeDocsHref('/x?tab=js#y', locale), `/${locale}/x?tab=js#y`)
  }
})

test('on a translated page, the home page gains the locale with no trailing slash', () => {
  assert.equal(localizeDocsHref('/', 'ja'), '/ja')
  assert.equal(localizeDocsHref('/#y', 'ko'), '/ko#y')
  assert.equal(localizeDocsHref('/?tab=js', 'zh'), '/zh?tab=js')
})

test('a path that only starts with the letters of a locale names no locale', () => {
  assert.equal(localizeDocsHref('/english/x', 'ja'), '/ja/english/x')
  assert.equal(localizeDocsHref('/japan', 'ko'), '/ko/japan')
  assert.equal(localizeDocsHref('/en-us#y', 'zh'), '/zh/en-us#y')
})

test('a path with a dot names a file and stays as written on every page, and a dot after the path does not count', () => {
  for (const href of ['/llms.txt', '/docs/assets/banners/x.png', '/files/guide.pdf#page=2', '/robots.txt?x=1', '/v1.0/setup']) {
    for (const locale of EVERY_LOCALE) assert.equal(localizeDocsHref(href, locale), href, `${href} on ${locale}`)
  }
  assert.equal(localizeDocsHref('/smart-contracts/core#v1.2', 'ja'), '/ja/smart-contracts/core#v1.2')
  assert.equal(localizeDocsHref('/x?v=1.2', 'ko'), '/ko/x?v=1.2')
  assert.equal(localizeDocsHref('/en/llms.txt', 'zh'), '/llms.txt')
})

test('a hash-only href points at the public path of its page, in every form the router gives that path', () => {
  assert.equal(docsLinkHref('#summary', '/en/smart-contracts/core', 'en'), '/smart-contracts/core#summary')
  assert.equal(docsLinkHref('#summary', '/smart-contracts/core#notes', 'en'), '/smart-contracts/core#summary')
  assert.equal(docsLinkHref('#summary', '/en', 'en'), '/#summary')
  assert.equal(docsLinkHref('#summary', '/en/a?tab=js', 'en'), '/a?tab=js#summary')
  assert.equal(docsLinkHref('#概要', '/ja/smart-contracts/core#old', 'ja'), '/ja/smart-contracts/core#概要')
  assert.equal(docsLinkHref('#y', '/zh', 'zh'), '/zh#y')
})

test('any other href on a page goes through the locale mapping', () => {
  assert.equal(docsLinkHref('/smart-contracts/core#summary', '/ja/agents', 'ja'), '/ja/smart-contracts/core#summary')
  assert.equal(docsLinkHref('/smart-contracts/core', '/en/agents', 'en'), '/smart-contracts/core')
  assert.equal(docsLinkHref('/en/x', '/ko/agents', 'ko'), '/x')
  assert.equal(docsLinkHref('https://github.com/metaplex-foundation', '/ja/agents', 'ja'), 'https://github.com/metaplex-foundation')
})
