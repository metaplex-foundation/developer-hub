import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conversionReport, markdocToMarkdown } from '../lib/markdown-export.mjs'

const convert = (body, urlPath = '/test') =>
  markdocToMarkdown(`---\ntitle: T\n---\n${body}\n`, { title: 'T', description: '', urlPath })

test('fee tags render their value', () => {
  const out = convert('A {% fee product="genesis" config="launchPool" fee="withdraw" /%} fee applies.')
  assert.match(out, /A \d+(\.\d+)?% fee applies\./)
})

test('protocol-fees renders a Markdown table', () => {
  const out = convert('{% protocol-fees program="core" showTitle=false /%}')
  assert.match(out, /\| Instruction \| Solana \|/)
})

test('curl and das examples are imported', () => {
  const curl = convert('{% code-tabs-imported from="agents/read_agent_das_search" frameworks="curl" /%}')
  assert.match(curl, /cURL:\n\n```bash\n/)
  const das = convert('{% code-tabs-imported from="token-metadata/fungibles/read" frameworks="das" /%}')
  assert.match(das, /DAS:\n\n```js\n/)
})

test('an import that renders nothing is reported', () => {
  convert('{% code-tabs-imported from="does/not/exist" /%}', '/missing')
  assert.ok(conversionReport.warnings.some((w) => w.startsWith('/missing:')))
})

test('packagesUsed renders a package list', () => {
  const out = convert('{% packagesUsed packages=["umi", "core"] type="npm" /%}')
  assert.match(out, /\[@metaplex-foundation\/umi\]\(https:\/\/www\.npmjs\.com\/package\/@metaplex-foundation\/umi\)/)
})

test('a heading left empty by a dropped widget is removed', () => {
  const out = convert('## Usage\n\nText.\n\n## Playground\n\n{% apiRenderer method="getAsset" /%}')
  assert.match(out, /## Usage/)
  assert.doesNotMatch(out, /## Playground/)
})

test('code blocks keep their content and Markdoc tags', () => {
  const code = '````md\n```js\nconst a = `x\n\n\n\ny`\n{% callout %}\n```\n````'
  assert.ok(convert(code).includes(code))
})

test('relative links become absolute', () => {
  assert.match(convert('See [Core](/smart-contracts/core).'), /\(https:\/\/www\.metaplex\.com\/docs\/smart-contracts\/core\)/)
})

test('a longer closing fence closes the block and inner fences stay inside', () => {
  const code = '````text\n```\nexample\n```\n{% callout %}\n`````'
  const out = convert(code)
  assert.ok(out.includes('{% callout %}'), out)
})

test('comment lines in imported examples are kept', () => {
  const out = convert('{% code-tabs-imported from="token-metadata/fungibles/create" frameworks="cli" /%}')
  const comments = out.split('\n').filter((l) => /^#\s/.test(l))
  assert.ok(comments.length >= 2, out)
})

test('a heading that is empty in the source is kept', () => {
  const out = convert('## Pagination Methods\n\n### By page\n\nText.\n\n## Other\n\n## Next\n\nMore.')
  assert.match(out, /## Pagination Methods/)
  assert.match(out, /## Other/)
})
