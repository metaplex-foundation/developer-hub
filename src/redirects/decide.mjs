import { matchLegacyRedirect } from './legacy.mjs'
import { resolveDeadUrlDetailed } from './dead-urls.mjs'

/**
 * What the middleware does with a docs path, without Next.js, so the rules can
 * be tested directly.
 *
 * - Mapped and migrated moves are permanent (308).
 * - A fallback to the nearest parent page is a guess, so it is temporary
 *   (307). Browsers cache a 308, and a page published later at the old path
 *   would stay hidden from returning visitors.
 */
export const PERMANENT = 308
export const TEMPORARY = 307

/**
 * True for the Markdown twin of an English page (public/<path>.md, written by
 * scripts/generate-markdown-pages.mjs). It is a real file, not a dead URL.
 * The twins are English only, and the docs home is /index.md.
 */
export function isMarkdownTwin(pathname, isRoute) {
  if (!pathname.endsWith('.md') || /^\/(ja|ko|zh)(\/|$)/.test(pathname)) return false
  const page = pathname === '/index.md' ? '/' : pathname.slice(0, -'.md'.length)
  return page !== '/index' && isRoute(page)
}

function deadUrl(pathname, isRoute) {
  return resolveDeadUrlDetailed(pathname, { isRoute, followRule: matchLegacyRedirect })
}

/**
 * @param {string} pathname  Request path without basePath.
 * @param {(path: string) => boolean} isRoute  True for a real page.
 * @returns {{ destination: string, status: 307|308 }|null}  null: do not redirect.
 */
export function decideRedirect(pathname, isRoute) {
  if (isMarkdownTwin(pathname, isRoute)) return null

  // /api/og is a Next API route (the OG image), not a docs page.
  const isNextInternal = pathname.startsWith('/_next') || pathname.startsWith('/api/og')
  // A file such as an image or `llms.txt` is never a dead docs URL. A `.md`
  // suffix or a version number (`/changelog/v1.3`) is.
  const isAssetFile = /\.(?!md$)[a-z][a-z0-9]*$/i.test(pathname) && !/https?:/.test(pathname)

  if (!isNextInternal && !isAssetFile && !isRoute(pathname)) {
    // Not a page: an old, renamed or malformed URL. Send it to the best
    // matching page, or let it fall through to the 404 page.
    const found = deadUrl(pathname, isRoute)
    if (found) return { destination: found.path, status: found.guessed ? TEMPORARY : PERMANENT }
  }

  // A few real files are still redirected on purpose (e.g. locale-only
  // leftovers), so the migration rules also apply to pages.
  const legacyDestination = matchLegacyRedirect(pathname)
  if (legacyDestination) {
    // A rule that points at a since-renamed page still lands on a real one in
    // a single hop.
    if (isRoute(legacyDestination)) return { destination: legacyDestination, status: PERMANENT }
    const found = deadUrl(legacyDestination, isRoute)
    if (!found) return { destination: legacyDestination, status: PERMANENT }
    return { destination: found.path, status: found.guessed ? TEMPORARY : PERMANENT }
  }

  return null
}
