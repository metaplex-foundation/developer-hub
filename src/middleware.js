import { NextResponse } from 'next/server';
import { prefersMarkdown } from './utils/accept.mjs';
import routes from '@/generated/routes.json'
import { resolveDeadUrl } from '@/redirects/dead-urls'

// Every public docs path (built by scripts/generate-route-manifest.mjs).
const routeSet = new Set(routes)
const isRoute = (pathname) => routeSet.has(pathname)

// Smart contracts path migration redirects
// Redirect old paths to new /smart-contracts/ structure
const smartContractRedirects = [
  'core',
  'token-metadata',
  'candy-machine',
  'core-candy-machine',
  'bubblegum-v2',
  'bubblegum',
  'mpl-hybrid',
  'token-auth-rules',
  'fusion',
  'hydra',
  'inscription',
];

// Dev tools path migration redirects
// Redirect old paths to new /dev-tools/ structure
const devToolsRedirects = [
  'umi',
  'cli',
  'amman',
  'shank',
  'das-api',
];

// Standalone page redirects to new locations
const standaloneRedirects = {
  // Legacy page redirects
  '/community-guides': '/solana',
  '/contact': '/',
  '/developer-tools': '/dev-tools',
  '/programs-and-tools': '/smart-contracts',
  '/zh/community-guides': '/zh/solana',
  '/zh/contact': '/zh',
  '/zh/developer-tools': '/zh/dev-tools',
  '/zh/programs-and-tools': '/zh/smart-contracts',
  '/zh/storage-providers': '/zh/smart-contracts/core-candy-machine/preparing-assets',
  // Locale-only page that never had an English version
  '/ja/solana/create-a-solana-token': '/ja/tokens/create-a-token',
  '/ko/solana/create-a-solana-token': '/ko/tokens/create-a-token',
  '/zh/solana/create-a-solana-token': '/zh/tokens/create-a-token',
  // Legacy pages moved under /solana
  '/rpc-providers': '/solana/rpcs-and-das',
  '/understanding-programs': '/solana/understanding-programs',
  '/ja/rpc-providers': '/ja/solana/rpcs-and-das',
  '/ko/rpc-providers': '/ko/solana/rpcs-and-das',
  '/zh/rpc-providers': '/zh/solana/rpcs-and-das',
  '/ja/understanding-programs': '/ja/solana/understanding-programs',
  '/ko/understanding-programs': '/ko/solana/understanding-programs',
  '/zh/understanding-programs': '/zh/solana/understanding-programs',
  // Genesis priced-sale renamed to presale
  '/smart-contracts/genesis/priced-sale': '/smart-contracts/genesis/presale',
  '/ja/smart-contracts/genesis/priced-sale': '/ja/smart-contracts/genesis/presale',
  '/ko/smart-contracts/genesis/priced-sale': '/ko/smart-contracts/genesis/presale',
  '/zh/smart-contracts/genesis/priced-sale': '/zh/smart-contracts/genesis/presale',
  // Genesis aggregation/api pages consolidated into integration-apis
  '/smart-contracts/genesis/aggregation': '/api',
  '/smart-contracts/genesis/api': '/api',
  // Agents: run-agent renamed to read-agent-data
  '/agents/run-agent': '/agents/read-agent-data',
  '/ja/agents/run-agent': '/ja/agents/read-agent-data',
  '/ko/agents/run-agent': '/ko/agents/read-agent-data',
  '/zh/agents/run-agent': '/zh/agents/read-agent-data',
  // Agents: agentic-commerce split into agent-finance and agent-commerce; old URL points to agent-finance (was about funding/capitalization)
  '/agents/agentic-commerce': '/agents/agent-finance',
  '/ja/agents/agentic-commerce': '/ja/agents/agent-finance',
  '/ko/agents/agentic-commerce': '/ko/agents/agent-finance',
  '/zh/agents/agentic-commerce': '/zh/agents/agent-finance',
  // Agents: Nori service-agent prototype replaced by the shipped Metaplex x402 service.
  // The name "Nori" now refers to the Metaplex AI copilot, a separate product.
  '/agents/nori': '/agents/x402',
  '/agents/nori/delegate-to-nori': '/agents/x402/payment-modes',
  '/agents/nori/pricing-and-billing': '/agents/x402/api-reference',
  '/agents/nori/example-agents': '/agents/x402/payment-modes',
  '/ja/agents/nori': '/ja/agents/x402',
  '/ja/agents/nori/delegate-to-nori': '/ja/agents/x402/payment-modes',
  '/ja/agents/nori/pricing-and-billing': '/ja/agents/x402/api-reference',
  '/ja/agents/nori/example-agents': '/ja/agents/x402/payment-modes',
  '/ko/agents/nori': '/ko/agents/x402',
  '/ko/agents/nori/delegate-to-nori': '/ko/agents/x402/payment-modes',
  '/ko/agents/nori/pricing-and-billing': '/ko/agents/x402/api-reference',
  '/ko/agents/nori/example-agents': '/ko/agents/x402/payment-modes',
  '/zh/agents/nori': '/zh/agents/x402',
  '/zh/agents/nori/delegate-to-nori': '/zh/agents/x402/payment-modes',
  '/zh/agents/nori/pricing-and-billing': '/zh/agents/x402/api-reference',
  '/zh/agents/nori/example-agents': '/zh/agents/x402/payment-modes',
  // Skill moved from dev-tools to agents
  '/dev-tools/skill': '/agents/skill',
  '/dev-tools/skill/installation': '/agents/skill/installation',
  '/dev-tools/skill/how-it-works': '/agents/skill/how-it-works',
  '/dev-tools/skill/programs-and-operations': '/agents/skill/programs-and-operations',
  '/ja/smart-contracts/genesis/aggregation': '/ja/api',
  '/ja/smart-contracts/genesis/api': '/ja/api',
  '/ko/smart-contracts/genesis/aggregation': '/ko/api',
  '/ko/smart-contracts/genesis/api': '/ko/api',
  '/zh/smart-contracts/genesis/aggregation': '/zh/api',
  '/zh/smart-contracts/genesis/api': '/zh/api',
}

// Legacy documentation migration: programs moved under /smart-contracts,
// tools under /dev-tools. Sub-paths are preserved and locale prefixes
// (/ja, /ko, /zh) are handled generically in legacyDocRedirect().
const legacyDocMigrations = {
  '/auction-house': '/smart-contracts/auction-house',
  '/fixed-price-sale': '/smart-contracts/fixed-price-sale',
  '/gumdrop': '/smart-contracts/gumdrop',
  '/token-entangler': '/smart-contracts/token-entangler',
  '/developer-tools/solita': '/dev-tools/solita',
  '/developer-tools/beet': '/dev-tools/beet',
  '/developer-tools/cusper': '/dev-tools/cusper',
  '/developer-tools/rust-bin': '/dev-tools/rust-bin',
  '/developer-tools/shank': '/dev-tools/shank',
  '/mobile-sdks': '/dev-tools/mobile-sdks',
}

// Genesis Integration APIs REST pages moved to the top-level /api section.
// The two SDK chain-method pages (fetch-bucket-state, fetch-deposit-state)
// stayed under Genesis, so only these slugs redirect. Locale-aware.
const integrationApisMovedSlugs = [
  'get-launch',
  'get-launches-by-token',
  'list-launches',
  'get-spotlight',
  'create-launch',
  'register',
  'claim-creator-rewards',
  'verify-twitter',
]

function integrationApisRedirect(pathname) {
  const match = pathname.match(
    /^\/(?:(ja|ko|zh)\/)?smart-contracts\/genesis\/integration-apis(?:\/([^/]+))?$/
  )
  if (!match) return null
  const localePrefix = match[1] ? `/${match[1]}` : ''
  const slug = match[2]
  if (!slug) return `${localePrefix}/api`
  if (integrationApisMovedSlugs.includes(slug)) return `${localePrefix}/api/${slug}`
  return null
}

function legacyDocRedirect(pathname) {
  const match = pathname.match(/^\/(?:(ja|ko|zh)\/)?legacy-documentation(\/.*)?$/)
  if (!match) return null
  const localePrefix = match[1] ? `/${match[1]}` : ''
  const rest = match[2] || ''
  // The old index page has no direct equivalent; deprecated programs are
  // listed in the Smart Contracts category.
  if (rest === '' || rest === '/') return `${localePrefix}/smart-contracts`
  for (const [oldPath, newPath] of Object.entries(legacyDocMigrations)) {
    if (rest === oldPath || rest.startsWith(`${oldPath}/`)) {
      return `${localePrefix}${newPath}${rest.slice(oldPath.length)}`
    }
  }
  return null
}

const redirectRules = {
  // Tokens guide URL restructure
  '/tokens': {
    '/guides/anchor-token-guide': '/tokens/anchor/create-token',
  },
  // Legacy UMI redirects - these specific sub-paths redirect to new destinations
  '/umi': {
    '/web3js-adapters': '/dev-tools/umi/web3js-differences-and-adapters',
    '/web3js-differences': '/dev-tools/umi/web3js-differences-and-adapters',
    '/connecting-to-umi': '/dev-tools/umi/getting-started',
  },
  '/toolbox': {
    '/': '/dev-tools/umi/toolbox',
    '/getting-started': '/dev-tools/umi/toolbox',
  },
  // New dev-tools UMI redirects
  '/dev-tools/umi': {
    '/web3js-adapters': '/dev-tools/umi/web3js-differences-and-adapters',
    '/web3js-differences': '/dev-tools/umi/web3js-differences-and-adapters',
    '/connecting-to-umi': '/dev-tools/umi/getting-started',
  },
  '/guides': {
    '/javascript/how-to-create-an-spl-token-on-solana':
      '/solana/javascript/how-to-create-a-solana-token',
    '/javascript/how-to-add-metadata-to-spl-tokens':
      '/smart-contracts/token-metadata/guides/how-to-add-metadata-to-spl-tokens',
    '/general/create-deterministic-metadata-with-turbo':
      '/smart-contracts/mpl-hybrid/guides/create-deterministic-metadata-with-turbo',
  },
  // Japanese guide redirects
  '/ja/guides': {
    '/javascript/how-to-create-an-spl-token-on-solana':
      '/ja/solana/javascript/how-to-create-a-solana-token',
    '/javascript/how-to-add-metadata-to-spl-tokens':
      '/ja/smart-contracts/token-metadata/guides/how-to-add-metadata-to-spl-tokens',
    '/general/create-deterministic-metadata-with-turbo':
      '/ja/smart-contracts/mpl-hybrid/guides/create-deterministic-metadata-with-turbo',
  },
  // Korean guide redirects
  '/ko/guides': {
    '/javascript/how-to-create-an-spl-token-on-solana':
      '/ko/solana/javascript/how-to-create-a-solana-token',
    '/javascript/how-to-add-metadata-to-spl-tokens':
      '/ko/smart-contracts/token-metadata/guides/how-to-add-metadata-to-spl-tokens',
    '/general/create-deterministic-metadata-with-turbo':
      '/ko/smart-contracts/mpl-hybrid/guides/create-deterministic-metadata-with-turbo',
  },
  // Japanese smart-contracts redirects
  '/ja/smart-contracts/bubblegum': {
    '/getting-started': '/ja/smart-contracts/bubblegum/sdk',
    '/getting-started/js': '/ja/smart-contracts/bubblegum/sdk/javascript',
    '/getting-started/rust': '/ja/smart-contracts/bubblegum/sdk/rust',
  },
  '/ja/smart-contracts/core': {
    '/getting-started': '/ja/smart-contracts/core/sdk',
  },
  '/ja/smart-contracts/core-candy-machine': {
    '/getting-started': '/ja/smart-contracts/core-candy-machine/sdk',
    '/getting-started/js': '/ja/smart-contracts/core-candy-machine/sdk/javascript',
    '/getting-started/rust': '/ja/smart-contracts/core-candy-machine/sdk/rust',
  },
  // Korean smart-contracts redirects
  '/ko/smart-contracts/bubblegum': {
    '/getting-started': '/ko/smart-contracts/bubblegum/sdk',
    '/getting-started/js': '/ko/smart-contracts/bubblegum/sdk/javascript',
    '/getting-started/rust': '/ko/smart-contracts/bubblegum/sdk/rust',
  },
  '/ko/smart-contracts/core': {
    '/getting-started': '/ko/smart-contracts/core/sdk',
  },
  '/ko/smart-contracts/core-candy-machine': {
    '/getting-started': '/ko/smart-contracts/core-candy-machine/sdk',
    '/getting-started/js': '/ko/smart-contracts/core-candy-machine/sdk/javascript',
    '/getting-started/rust': '/ko/smart-contracts/core-candy-machine/sdk/rust',
  },
  // Chinese guide redirects
  '/zh/guides': {
    '/javascript/how-to-create-an-spl-token-on-solana':
      '/zh/solana/javascript/how-to-create-a-solana-token',
    '/javascript/how-to-add-metadata-to-spl-tokens':
      '/zh/smart-contracts/token-metadata/guides/how-to-add-metadata-to-spl-tokens',
    '/general/create-deterministic-metadata-with-turbo':
      '/zh/smart-contracts/mpl-hybrid/guides/create-deterministic-metadata-with-turbo',
  },
  // Chinese smart-contracts redirects
  '/zh/smart-contracts/bubblegum': {
    '/getting-started': '/zh/smart-contracts/bubblegum/sdk',
    '/getting-started/js': '/zh/smart-contracts/bubblegum/sdk/javascript',
    '/getting-started/rust': '/zh/smart-contracts/bubblegum/sdk/rust',
  },
  '/zh/smart-contracts/core': {
    '/getting-started': '/zh/smart-contracts/core/sdk',
  },
  '/zh/smart-contracts/core-candy-machine': {
    '/getting-started': '/zh/smart-contracts/core-candy-machine/sdk',
    '/getting-started/js': '/zh/smart-contracts/core-candy-machine/sdk/javascript',
    '/getting-started/rust': '/zh/smart-contracts/core-candy-machine/sdk/rust',
  },
  // Legacy redirects - old paths (a) redirect to old destinations (b)
  // The smart contract redirects will then redirect (b) to new paths (c)
  '/bubblegum': {
    '/getting-started': '/smart-contracts/bubblegum/sdk',
    '/getting-started/js': '/smart-contracts/bubblegum/sdk/javascript',
    '/getting-started/rust': '/smart-contracts/bubblegum/sdk/rust',
    '/fetch-cnfts': '/smart-contracts/bubblegum-v2/fetch-cnfts',
    '/concurrent-merkle-trees': '/smart-contracts/bubblegum-v2/concurrent-merkle-trees',
    '/stored-nft-data': '/smart-contracts/bubblegum-v2/stored-nft-data',
    '/hashed-nft-data': '/smart-contracts/bubblegum-v2/hashed-nft-data',
    '/merkle-tree-canopy': '/smart-contracts/bubblegum-v2/merkle-tree-canopy',
    '/faq': '/smart-contracts/bubblegum-v2/faq',
  },
  '/core': {
    '/getting-started': '/smart-contracts/core/sdk',
    'guides/javascript/how-to-create-a-core-nft-asset':
      '/smart-contracts/core/guides/javascript/how-to-create-a-core-nft-asset-with-javascript',
  },
  '/core-candy-machine': {
    '/getting-started': '/smart-contracts/core-candy-machine/sdk',
    '/getting-started/js': '/smart-contracts/core-candy-machine/sdk/javascript',
    '/getting-started/rust': '/smart-contracts/core-candy-machine/sdk/rust',
  },
  '/mpl-hybrid': {
    'guides/mpl-404-hyrbid-ui-template':
      '/smart-contracts/mpl-hybrid/guides/mpl-404-hybrid-ui-template',
  },
  // New path redirects for specific sub-paths
  '/smart-contracts/bubblegum': {
    '/getting-started': '/smart-contracts/bubblegum/sdk',
    '/getting-started/js': '/smart-contracts/bubblegum/sdk/javascript',
    '/getting-started/rust': '/smart-contracts/bubblegum/sdk/rust',
    '/fetch-cnfts': '/smart-contracts/bubblegum-v2/fetch-cnfts',
    '/concurrent-merkle-trees': '/smart-contracts/bubblegum-v2/concurrent-merkle-trees',
    '/stored-nft-data': '/smart-contracts/bubblegum-v2/stored-nft-data',
    '/hashed-nft-data': '/smart-contracts/bubblegum-v2/hashed-nft-data',
    '/merkle-tree-canopy': '/smart-contracts/bubblegum-v2/merkle-tree-canopy',
    '/faq': '/smart-contracts/bubblegum-v2/faq',
  },
  '/smart-contracts/core': {
    '/getting-started': '/smart-contracts/core/sdk',
    'guides/javascript/how-to-create-a-core-nft-asset':
      '/smart-contracts/core/guides/javascript/how-to-create-a-core-nft-asset-with-javascript',
  },
  '/smart-contracts/core-candy-machine': {
    '/getting-started': '/smart-contracts/core-candy-machine/sdk',
    '/getting-started/js': '/smart-contracts/core-candy-machine/sdk/javascript',
    '/getting-started/rust': '/smart-contracts/core-candy-machine/sdk/rust',
  },
  '/smart-contracts/mpl-hybrid': {
    'guides/mpl-404-hyrbid-ui-template':
      '/smart-contracts/mpl-hybrid/guides/mpl-404-hybrid-ui-template',
  },
  // Legacy Aura redirects - redirect to new dev-tools/das-api paths
  '/aura': {
    '/api/v1/das/get-asset': '/dev-tools/das-api/methods/get-asset',
    '/api/v1/das/get-asset-batch': '/dev-tools/das-api/methods/get-assets',
    '/api/v1/das/get-asset-proof': '/dev-tools/das-api/methods/get-asset-proof',
    '/api/v1/das/get-asset-proof-batch': '/dev-tools/das-api/methods/get-asset-proofs',
    '/api/v1/das/get-assets-by-owner': '/dev-tools/das-api/methods/get-assets-by-owner',
    '/api/v1/das/get-assets-by-authority': '/dev-tools/das-api/methods/get-assets-by-authority',
    '/api/v1/das/get-assets-by-creator': '/dev-tools/das-api/methods/get-assets-by-creator',
    '/api/v1/das/get-assets-by-group': '/dev-tools/das-api/methods/get-assets-by-group',
    '/api/v1/das/get-grouping': '/dev-tools/das-api/methods/get-grouping',
    '/api/v1/das/get-signatures-for-asset': '/dev-tools/das-api/methods/get-asset-signatures',
    '/api/v1/das/search-assets': '/dev-tools/das-api/methods/search-assets',
  },
}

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

/**
 * The site's path-migration rules. Returns the new path for an old one, or
 * null. Pure, so resolveDeadUrl() can chain it with the dead-URL tables.
 */
function matchLegacyRedirect(pathname) {
  // Redirect /en/* paths to root /* for backwards compatibility
  // This ensures users visiting /en/core are redirected to /core
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    return pathname === '/en' ? '/' : pathname.slice('/en'.length)
  }

  // Handle standalone page redirects first
  if (standaloneRedirects[pathname]) {
    return standaloneRedirects[pathname]
  }

  // Handle legacy-documentation migration redirects (locale-aware)
  const legacyDocDestination = legacyDocRedirect(pathname)
  if (legacyDocDestination) {
    return legacyDocDestination
  }

  // Genesis Integration APIs pages moved to /api (locale-aware)
  const integrationApisDestination = integrationApisRedirect(pathname)
  if (integrationApisDestination) {
    return integrationApisDestination
  }

  // Handle legacy redirects FIRST (specific sub-path redirects)
  // This ensures old bookmarked URLs like /bubblegum/getting-started
  // redirect directly to the final destination /smart-contracts/bubblegum/sdk
  for (const [rootPath, rule] of Object.entries(redirectRules)) {
    if (pathname.startsWith(rootPath)) {
      if (typeof rule === 'string') {
        // Direct redirect
        return rule
      } else if (typeof rule === 'object') {
        // Nested redirects
        const subPath = pathname.slice(rootPath.length) || '/'
        const destination = rule[subPath]
        if (destination) {
          return destination
        }
      }
    }
  }

  // Handle smart contract path migration redirects
  // Redirect /core/* to /smart-contracts/core/*, etc.
  // This catches any paths not handled by the specific redirects above
  for (const product of smartContractRedirects) {
    if (pathname === `/${product}` || pathname.startsWith(`/${product}/`)) {
      const newPath = pathname.replace(`/${product}`, `/smart-contracts/${product}`)
      return newPath
    }
  }

  // Handle dev tools path migration redirects
  // Redirect /umi/* to /dev-tools/umi/*, etc.
  // This catches any paths not handled by the specific redirects above
  for (const product of devToolsRedirects) {
    if (pathname === `/${product}` || pathname.startsWith(`/${product}/`)) {
      const newPath = pathname.replace(`/${product}`, `/dev-tools/${product}`)
      return newPath
    }
  }

  // Redirect /guides/* to /solana/* (path rename)
  if (pathname === '/guides' || pathname.startsWith('/guides/')) {
    const newPath = pathname.replace('/guides', '/solana')
    return newPath
  }

  // Handle Japanese, Korean, and Chinese path migration redirects
  // Redirect /ja/core/* to /ja/smart-contracts/core/*, /ko/umi/* to /ko/dev-tools/umi/*, etc.
  for (const lang of ['ja', 'ko', 'zh']) {
    if (pathname.startsWith(`/${lang}/`)) {
      // Smart contract redirects for localized paths
      for (const product of smartContractRedirects) {
        if (pathname === `/${lang}/${product}` || pathname.startsWith(`/${lang}/${product}/`)) {
          const newPath = pathname.replace(`/${lang}/${product}`, `/${lang}/smart-contracts/${product}`)
          return newPath
        }
      }
      // Dev tools redirects for localized paths
      for (const product of devToolsRedirects) {
        if (pathname === `/${lang}/${product}` || pathname.startsWith(`/${lang}/${product}/`)) {
          const newPath = pathname.replace(`/${lang}/${product}`, `/${lang}/dev-tools/${product}`)
          return newPath
        }
      }
      // Redirect /lang/guides/* to /lang/solana/* (path rename)
      if (pathname === `/${lang}/guides` || pathname.startsWith(`/${lang}/guides/`)) {
        const newPath = pathname.replace(`/${lang}/guides`, `/${lang}/solana`)
        return newPath
      }
    }
  }

  return null
}

/**
 * Where a redirect should land. A destination that is not a page is passed
 * through resolveDeadUrl(), so old rules that point at a since-renamed page
 * still land on a real one in a single hop.
 */
function finalDestination(pathname) {
  if (isRoute(pathname)) return pathname
  return resolveDeadUrl(pathname, { isRoute, followRule: matchLegacyRedirect }) || pathname
}

/**
 * True for the Markdown twin of an English page (public/<path>.md, written by
 * scripts/generate-markdown-pages.mjs). It is a real file, not a dead URL.
 * The twins are English only, and the docs home is /index.md.
 */
function isMarkdownTwin(pathname) {
  if (!pathname.endsWith('.md') || /^\/(ja|ko|zh)(\/|$)/.test(pathname)) return false
  const page = pathname === '/index.md' ? '/' : pathname.slice(0, -'.md'.length)
  return page !== '/index' && isRoute(page)
}

export function middleware(request) {
  const { pathname } = request.nextUrl

  if (isMarkdownTwin(pathname)) return NextResponse.next()

  // /api/og is a Next API route (the OG image), not a docs page.
  const isNextInternal = pathname.startsWith('/_next') || pathname.startsWith('/api/og')
  // A file such as an image or `llms.txt` is never a dead docs URL. A `.md`
  // suffix or a version number (`/changelog/v1.3`) is.
  const isAssetFile = /\.(?!md$)[a-z][a-z0-9]*$/i.test(pathname) && !/https?:/.test(pathname)

  if (!isNextInternal && !isAssetFile && !isRoute(pathname)) {
    // Not a page: an old, renamed or malformed URL. Send it to the best
    // matching page, or let it fall through to the 404 page.
    const destination = resolveDeadUrl(pathname, {
      isRoute,
      followRule: matchLegacyRedirect,
    })
    if (destination) return redirectTo(request, destination)
  }

  // A few real files are still redirected on purpose (e.g. locale-only
  // leftovers), so the migration rules also apply to pages.
  const legacyDestination = matchLegacyRedirect(pathname)
  if (legacyDestination) {
    return redirectTo(request, finalDestination(legacyDestination))
  }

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
