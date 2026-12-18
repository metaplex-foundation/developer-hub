import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { deadUrlTables } from '../../src/redirects/dead-urls.mjs'
import { matchLegacyRedirect } from '../../src/redirects/legacy.mjs'
import { decideRedirect } from '../../src/redirects/decide.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const MANIFEST = path.join(ROOT, 'src', 'generated', 'routes.json')

// Always test against the pages in the working tree, not a stale manifest.
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-route-manifest.mjs')], {
  stdio: 'ignore',
})
const routes = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))
const routeSet = new Set(routes)
const isRoute = (p) => routeSet.has(p)
const LOCALES = ['', '/ja', '/ko', '/zh']
const withLocale = (locale, p) => (p === '/' ? locale || '/' : `${locale}${p}`)

const mappedSources = [...Object.keys(deadUrlTables.EXACT), ...Object.keys(deadUrlTables.PREFIXES)]

test('every mapped source resolves to an existing page in one hop, in every locale', () => {
  const failures = []
  for (const source of mappedSources) {
    for (const locale of LOCALES) {
      const from = withLocale(locale, source)
      if (isRoute(from)) continue // a real page wins; see the next test
      const result = decideRedirect(from, isRoute)
      if (!result) {
        failures.push(`${from}: no redirect`)
      } else if (!isRoute(result.destination)) {
        failures.push(`${from} -> ${result.destination}: not a page`)
      } else if (decideRedirect(result.destination, isRoute)) {
        failures.push(`${from} -> ${result.destination}: needs a second hop`)
      }
    }
  }
  assert.deepEqual(failures, [])
})

test('mapped sources redirect with 308', () => {
  const failures = []
  for (const source of mappedSources) {
    for (const locale of LOCALES) {
      const from = withLocale(locale, source)
      if (isRoute(from)) continue
      const result = decideRedirect(from, isRoute)
      if (result && result.status !== 308) failures.push(`${from}: ${result.status}`)
    }
  }
  assert.deepEqual(failures, [])
})

test('an existing page is never redirected by the dead-URL rules', () => {
  // Only the site's own migration rules (legacy.mjs) may redirect a real page.
  const failures = []
  for (const route of routes) {
    const result = decideRedirect(route, isRoute)
    if (result && !matchLegacyRedirect(route)) failures.push(`${route} -> ${result.destination}`)
  }
  assert.deepEqual(failures, [])
})

test('a guessed parent fallback redirects with 307, not 308', () => {
  const sections = routes.filter((r) => r.split('/').filter(Boolean).length >= 2 && !/^\/(ja|ko|zh)\//.test(r))
  assert.ok(sections.length > 100)
  let checked = 0
  for (const section of sections) {
    const from = `${section}/zz-page-that-does-not-exist`
    const result = decideRedirect(from, isRoute)
    if (!result) continue
    checked += 1
    assert.equal(result.status, 307, `${from} -> ${result.destination}`)
    assert.ok(isRoute(result.destination), `${from} -> ${result.destination}`)
  }
  assert.ok(checked > 50, `only ${checked} guessed redirects were exercised`)
  assert.deepEqual(decideRedirect('/api/nope', isRoute), { destination: '/api', status: 307 })
  assert.deepEqual(decideRedirect('/ja/api/nope', isRoute), { destination: '/ja/api', status: 307 })
})

test('a known move redirects with 308', () => {
  assert.deepEqual(decideRedirect('/programs/candy-machine/minting', isRoute), {
    destination: '/smart-contracts/candy-machine/mint',
    status: 308,
  })
})

test('Markdown copies of pages pass through', () => {
  const english = routes.filter((r) => r !== '/' && !/^\/(ja|ko|zh)(\/|$)/.test(r))
  assert.ok(english.length > 100)
  for (const route of english) {
    assert.equal(decideRedirect(`${route}.md`, isRoute), null, `${route}.md`)
  }
  assert.equal(decideRedirect('/index.md', isRoute), null)
})

test('a pasted link with nothing real in front of it does not redirect to the docs home', () => {
  for (const from of ['/https://anything', '/http://example.com/x', '/ja/https://anything', '/zh/https:/example.com']) {
    assert.equal(decideRedirect(from, isRoute), null, from)
  }
})

test('a path with no parent page stays a 404', () => {
  assert.equal(decideRedirect('/zz-not-a-section/page', isRoute), null)
})
