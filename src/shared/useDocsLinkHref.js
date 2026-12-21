import { useRouter } from 'next/router'

import { localizeDocsHref } from '@/config/languages'
import { useLocale } from '@/contexts/LocaleContext'

/**
 * Returns a function that gives the href a docs link opens on the current
 * page. A root-relative href goes through localizeDocsHref with the page's
 * locale, and a hash-only href points at the page's public path.
 *
 * next/link resolves a hash-only href against router.asPath, which is the
 * internal /en/* route during prerendering. English pages would otherwise ship
 * /docs/en/...#id links that middleware answers with a 308. Keep these on
 * next/link rather than a plain <a>: Back stops scrolling if the router does
 * not see the hash change.
 */
export function useDocsLinkHref() {
  const { asPath } = useRouter()
  const { locale } = useLocale()
  const pagePath = asPath.split('#')[0].replace(/^\/en(?=\/|$)/, '') || '/'

  return (href) => (href.startsWith('#') ? `${pagePath}${href}` : localizeDocsHref(href, locale))
}
