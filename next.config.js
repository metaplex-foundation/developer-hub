const withMarkdoc = require('@markdoc/next.js')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')

// src/middleware.js imports this route list. `pnpm build` and `pnpm dev` write it
// first; a bare `next build` would otherwise fail with "Module not found".
if (!fs.existsSync(path.join(__dirname, 'src', 'generated', 'routes.json'))) {
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'generate-route-manifest.mjs')], {
    stdio: 'inherit',
  })
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/docs',
  reactStrictMode: true,
  pageExtensions: ['js', 'jsx', 'md'],
  experimental: {
    scrollRestoration: true,
    // Compile in a separate worker that exits before page data collection.
    // Next.js turns this off by default when a custom `webpack` config is present,
    // which kept ~4 GB of compiler memory alive while the page workers started.
    webpackBuildWorker: true,
    // Each static-generation worker grows to ~1.5 GB over the ~2,300 pages.
    // Two workers keep the build's peak memory ~0.7 GB lower than the default
    // (CPU count - 1) at the same build time (DEV-276).
    cpus: 2,
  },
  async headers() {
    // Markdown copies of pages for AI agents (scripts/generate-markdown-pages.mjs)
    // and the llms.txt family (scripts/generate-llms-txt.mjs).
    return [
      {
        // Page URLs serve HTML or Markdown depending on Accept (src/middleware.js).
        // Set here as well as in middleware so the header survives on Vercel.
        source: '/:path((?!_next/).*)',
        headers: [{ key: 'Vary', value: 'Accept' }],
      },
      {
        // The .md copies duplicate the HTML pages; point search engines at
        // the HTML. (No noindex: AI crawlers that honour it should still read these.)
        source: '/:path*.md',
        headers: [
          { key: 'Content-Type', value: 'text/markdown; charset=utf-8' },
          { key: 'Link', value: '<https://www.metaplex.com/docs/:path*>; rel="canonical"' },
        ],
      },
      {
        source: '/index.md',
        headers: [{ key: 'Link', value: '<https://www.metaplex.com/docs>; rel="canonical"' }],
      },
      {
        source: '/:path*/llms-full.txt',
        headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }],
      },
    ]
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/docs',
        basePath: false,
        permanent: false,
      },
      {
        source: '/:path((?!docs(?:/|$)|_next/|api/|.*\\..*).*)',
        destination: '/docs/:path',
        basePath: false,
        permanent: false,
      },
      // The middleware skips paths with a dot, so the Markdown copies of the
      // retired agent token pages redirect here, to the pages their HTML URLs
      // redirect to in src/middleware.js.
      {
        source: '/agents/create-agent-token.md',
        destination: '/agents/agent-finance.md',
        permanent: true,
      },
      {
        source: '/dev-tools/cli/agents/set-agent-token.md',
        destination: '/dev-tools/cli/agents.md',
        permanent: true,
      },
    ]
  },
  webpack: (config, { isServer }) => {
    // Tell webpack to NOT parse example files as modules
    // This prevents webpack from trying to resolve their imports
    // Add each docs page's last-modified date to its frontmatter before
    // Markdoc parses it (see scripts/generate-last-modified.mjs).
    config.module.rules.push({
      test: /\.md$/,
      include: path.join(__dirname, 'src', 'pages'),
      enforce: 'pre',
      use: [path.join(__dirname, 'scripts', 'last-modified-loader.cjs')],
    })

    config.module.noParse = [
      /src\/examples\/.*\/(kit|umi|shank|anchor)\.(js|rs)$/,
    ]

    // Don't bundle fs/path modules for the client
    // (they're only used in example index.js files at build time)
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      }
    }

    return config
  },
}

module.exports = withMarkdoc({
  tokenizerOptions: { allowComments: true },
})(nextConfig)
