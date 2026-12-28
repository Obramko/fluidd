export type CustomNavLink = {
  title: string
  href: string
  newTab: boolean
  icon?: string
}

const svgPathRegExp = /^m[\d\s.,+\-emzlhvcsqta]+$/i

/**
 * The address a link in `navi.json` is relative to: the host that serves
 * Moonraker, without Moonraker's own port. That is the page itself unless
 * Fluidd shows a printer on another host.
 */
export const getPrinterBaseUrl = (apiUrl: string, pageUrl: string): string => {
  const page = new URL(pageUrl)

  if (!URL.canParse(apiUrl)) {
    return page.origin
  }

  const api = new URL(apiUrl)

  if (api.hostname === page.hostname) {
    return page.origin
  }

  return api.port === '7125' || api.port === '7130'
    ? `${api.protocol}//${api.hostname}`
    : api.origin
}

/**
 * Reads the links of `.fluidd-theme/navi.json`. Entries that are not complete
 * or don't lead to a web page are left out.
 */
export const parseCustomNavLinks = (content: unknown, baseUrl: string): CustomNavLink[] => {
  if (!Array.isArray(content)) {
    return []
  }

  return content
    .filter(
      (item): item is Record<string, unknown> =>
        item != null &&
        typeof item === 'object' &&
        typeof item.title === 'string' &&
        typeof item.href === 'string' &&
        URL.canParse(item.href, baseUrl) &&
        /^https?:$/.test(new URL(item.href, baseUrl).protocol)
    )
    .sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0))
    .map(({ title, href, target, icon }) => ({
      title: String(title),
      href: new URL(String(href), baseUrl).href,
      newTab: target === '_blank',
      icon: typeof icon === 'string' && svgPathRegExp.test(icon.trim()) ? icon.trim() : undefined
    }))
}
