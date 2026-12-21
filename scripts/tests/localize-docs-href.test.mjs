import { test } from 'node:test'
import assert from 'node:assert/strict'

import { localizeDocsHref } from '../../src/config/languages.js'

const TRANSLATED = ['ja', 'ko', 'zh']
const EVERY_LOCALE = ['en', ...TRANSLATED]

test('an href that is not root-relative stays as written, on every page', () => {
  for (const href of ['#summary', 'helpers#gpa-builders', '../core', 'https://github.com/metaplex-foundation', 'mailto:a@b.c', '//cdn.example.com/x.js']) {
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
