import { NextResponse } from 'next/server';
import { prefersMarkdown } from './utils/accept.mjs';
import routes from '@/generated/routes.json'
import { decideRedirect, isMarkdownTwin } from '@/redirects/decide.mjs'

// Every public docs path (built by scripts/generate-route-manifest.mjs).
const routeSet = new Set(routes)
const isRoute = (pathname) => routeSet.has(pathname)

/**
 * Create a basePath-aware redirect.
 * Using request.nextUrl.clone() ensures basePath is automatically included
 * in the redirect URL. new URL(path, request.url) does NOT include basePath.
 */
function redirectTo(request, path, status = 308) {
  const url = request.nextUrl.clone()
  url.pathname = path
  // NextURL re-applies the request's trailing slash; drop it so the target
  // loads without a second redirect.
  const target = new URL(url.toString())
  if (path !== '/' && target.pathname.endsWith('/')) {
    target.pathname = target.pathname.slice(0, -1)
  }
  return NextResponse.redirect(target, status)
}

export function middleware(request) {
  const { pathname } = request.nextUrl

  if (isMarkdownTwin(pathname, isRoute)) return NextResponse.next()

  // Dead URLs go to the best matching page (307 when the page is a guess,
  // 308 for a mapped or migrated one). See src/redirects/decide.js.
  const redirect = decideRedirect(pathname, isRoute)
  if (redirect) return redirectTo(request, redirect.destination, redirect.status)

  // Agents that ask for Markdown get the page's generated .md copy
  // (public/<path>.md, written by scripts/generate-markdown-pages.mjs).
  // English only; the .md files are not generated for /ja, /ko, /zh.
  if (prefersMarkdown(request.headers.get('accept')) &&
      !/^\/(ja|ko|zh)(\/|$)/.test(pathname) &&
      !pathname.startsWith('/_next') &&
      !pathname.startsWith('/api/og') &&
      !pathname.includes('.')) {
    const url = request.nextUrl.clone()
    url.pathname = pathname === '/' ? '/index.md' : `${pathname.replace(/\/$/, '')}.md`
    const response = NextResponse.rewrite(url)
    response.headers.set('Vary', 'Accept')
    return response
  }

  // Rewrite root paths to /en/* for English content
  // Skip paths that start with /ja, /ko, /zh, /en, /_next, or contain a file
  // extension. /api/og (the OG-image Next API route) must keep its literal
  // path; every other /api/* path is documentation content under
  // src/pages/{locale}/api and needs the /en rewrite like any docs page.
  if (!pathname.startsWith('/ja') &&
      !pathname.startsWith('/ko') &&
      !pathname.startsWith('/zh') &&
      !pathname.startsWith('/_next') &&
      !pathname.startsWith('/api/og') &&
      !pathname.includes('.')) {
    const url = request.nextUrl.clone()
    url.pathname = `/en${pathname === '/' ? '' : pathname}`
    // HTML and Markdown are served from the same URL depending on Accept.
    const response = NextResponse.rewrite(url)
    response.headers.set('Vary', 'Accept')
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Explicitly match the root path (basePath root may not match the regex below)
    '/',
    // Match all paths except static files, _next, and api
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
    // Dead URLs that contain a dot: a `.md` suffix, a Markdown link pasted
    // into the path (`/bubblegumhttps:/www.npmjs.com/...`).
    '/(.*\\.md)',
    '/(.*https?:.*)',
    // Version numbers in old paths: `/token-metadata/v1.0.0/nft-standard`.
    '/(.*\\.\\d.*)',
  ],
}
