// /menu belongs to the online shop (when the module is on). On the custom domain the storefront build is embedded
// under /menu; elsewhere (previews, Vercel URLs) /menu redirects to the standalone shop.
// The embedded shop reads its settings from storefront_* cookies; storefront_google_maps_api_key_v1 hands it the
// project's Google key (allowed on the custom domain), so the shop's address search and maps work under /menu.
// They are set when the guest opens /menu, never by a background prefetch of a link to it.

/** Whether a request is Next's router working in the background (prefetch or RSC fetch), not a page the guest opens. */
export function backgroundRequest(headers: { get(name: string): string | null }): boolean {
  return (
    headers.get("next-router-prefetch") !== null ||
    headers.get("rsc") !== null ||
    headers.get("purpose") === "prefetch" ||
    (headers.get("sec-purpose") ?? "").includes("prefetch")
  )
}

export type MenuRoute =
  | { kind: "next" }
  | { kind: "rewrite"; url: string; cookies: Record<string, string> }
  | { kind: "redirect"; url: string }

export function menuRoute(input: {
  host: string
  pathname: string
  search: string
  shopOn: boolean
  embedDomain: string
  embedOrigin: string
  onlineShopUrl: string | null
  /** The language the visitor reads the site in (the DE/EN switch), which the shop opens in. */
  language: string
  /** The site's own language (the language when there is no choice); the standalone shop always gets ?lng={language}. */
  siteLanguage?: string
  googleMapsApiKey: string | null
  /** A request Next's router makes in the background (a link prefetch on hover or in view, an RSC fetch). */
  background?: boolean
}): MenuRoute {
  if (!input.shopOn) return { kind: "next" }
  const host = input.host.toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "")
  if (input.embedDomain && host === input.embedDomain.toLowerCase().replace(/^www\./, "")) {
    return {
      kind: "rewrite",
      url: `${input.embedOrigin.replace(/\/+$/, "")}${input.pathname}${input.search}`,
      // Only a guest opening the shop gets its storefront_* cookies, never a background prefetch of a /menu link
      // (TP.QF0.7 DW7: hovering a link on a page must not set them before a cookie choice).
      cookies: input.background ? {} : {
        storefront_base_path: "/menu",
        storefront_locale: input.language,
        ...(input.googleMapsApiKey ? { storefront_google_maps_api_key_v1: input.googleMapsApiKey } : {}),
      },
    }
  }
  if (!input.onlineShopUrl) return { kind: "next" }
  const rest = input.pathname.replace(/^\/menu/, "")
  // WT.QF0.2: the standalone shop has no /{language} pages (it reads "/en" as a company and shows its 404); it takes
  // the visitor's language from ?lng=. Always sent, the site's own language too: without it the shop opens in the
  // restaurant's language, which can differ from the site's, and a past ?lng= would stick. The visitor's own query
  // goes along as it came (appended to, never rebuilt); a lng it already carries is left alone.
  const search = /(?:^\?|&)lng=/.test(input.search) ? input.search : `${input.search}${input.search ? "&" : "?"}lng=${encodeURIComponent(input.language)}`
  return { kind: "redirect", url: `${input.onlineShopUrl.replace(/\/+$/, "")}${rest}${search}` }
}
