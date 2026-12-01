import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prefersMarkdown } from '../../src/utils/accept.mjs'

test('Markdown is served only when the Accept header prefers it', () => {
  assert.equal(prefersMarkdown('text/markdown'), true)
  assert.equal(prefersMarkdown('text/x-markdown'), true)
  assert.equal(prefersMarkdown('text/markdown, text/*;q=0.5'), true)
  assert.equal(prefersMarkdown('text/markdown, text/html'), true)
})

test('HTML wins for browsers, wildcards and higher-quality ranges', () => {
  assert.equal(prefersMarkdown(''), false)
  assert.equal(prefersMarkdown(null), false)
  assert.equal(prefersMarkdown('*/*'), false)
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'), false)
  assert.equal(prefersMarkdown('text/markdown;q=0.5, text/*;q=1'), false)
  assert.equal(prefersMarkdown('text/markdown;q=0.5, text/html'), false)
  assert.equal(prefersMarkdown('text/markdown;q=0'), false)
})
