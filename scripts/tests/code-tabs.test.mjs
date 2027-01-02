import { test } from 'node:test'
import assert from 'node:assert/strict'

import { applyCurlLabel } from '../../src/components/code/applyCurlLabel.js'

const examples = [
  { framework: 'Umi', language: 'typescript' },
  { framework: 'cURL', language: 'bash' },
]

test('without curlLabel the examples are untouched, so every other page keeps its labels', () => {
  assert.equal(applyCurlLabel(examples, ''), examples)
  assert.equal(applyCurlLabel(examples, undefined), examples)
})

test('curlLabel labels only the cURL tab, and does not change the shared example', () => {
  const labelled = applyCurlLabel(examples, 'cURL')
  assert.deepEqual(labelled.map((e) => e.label), [undefined, 'cURL'])
  assert.equal(examples[1].label, undefined)
})
