# FoodAmigos site template

The base every FoodAmigos Website Studio website starts from. Max (the Website Studio agent) creates each website's
v0 chat from this repository (`POST /chats/from-repo`), writes the restaurant's values into `lib/site-defaults.ts`,
and v0 then designs the restaurant's own pages. Everything every site must have is already here, so v0 never builds
it again. **None of it is styled**: plain semantic HTML with `data-slot` hooks, an empty theme and no UI components,
so the template has no influence on how v0 designs the site. Two exceptions: the promo bar, which no build step
restyles, comes with a neutral look (one centred line in the page's colours swapped, the close button at its end); and
the legal pages (`components/legal/legal-blocks.tsx`) have a neutral, readable layout that inherits the site's fonts and
colours (a centred column with side padding, top spacing clear of a fixed header via `--legal-page-top`), so they never
ship as bare markup; restyle them to the site's design.

| What | Where |
|---|---|
| Legal pages from the site API, per language: Impressum, privacy policy, cookie policy | `app/impressum`, `app/datenschutzerklaerung` · `app/privacy-policy`, `app/cookie-richtlinie` · `app/cookie-policy`, `components/legal` |
| Cookie banner and consent (analytics, embedded media and restaurant scripts only after Accept) | `components/consent`, `lib/consent.ts` |
| Umami analytics after consent | `components/consent/analytics.tsx` |
| The coupons page for search engines (`/angebote` · `/coupons`): h1, FAQ, FAQ JSON-LD; in the sitemap, not in the navigation | `app/angebote`, `app/coupons`, `components/seo`, `lib/seo-pages.ts` |
| Dish pages (`/tags/{slug}`, the same path in every language): h1, copy, the dish's menu items with photos (through `/_next/image`), CTAs for the modules that are on, FAQ with FAQPage JSON-LD (`FaqBlock`); in the sitemap, 404 for unknown slugs and drafts | `app/tags/[slug]`, `components/seo/tag-page.tsx`, `components/seo/faq-block.tsx`, `lib/tag-pages.ts`, `lib/faq.ts` |
| The dish page fixture `/tags/preview` (draft deployments only: `VERCEL_ENV` isn't `production`, i.e. v0's sandbox, `pnpm dev` and preview deployments): a sample dish page through the same `TagPageView`, with the menu's first 3 products and placeholder copy in the site's language; noindex, never in the sitemap; in production `preview` is an ordinary slug (404 unless a live page has it) | `lib/tag-page-preview.ts`, `components/seo/tag-page.tsx`, `PRODUCTION_DEPLOYMENT` in `lib/config.ts` |
| Home FAQ (`<SiteFaq />` on the home page): the four questions Max writes (`GET /faq`, in the site's language), "What are you known for?" linking every live dish page; the home's own questions go in as `extraItems`, each with the `key` (`known_for`, `meals`, `service`, `areas`) of the standard question it answers (standard questions only added when absent, known-for links appended; a dish page that left live loses its link with its 404); left out when `/faq` fails or is empty | `components/seo/site-faq.tsx`, `lib/site-faq.ts` |
| Locations and opening hours with today's status, route link and map after consent (`/standort-und-oeffnungszeiten` · `/location-and-hours`) | `app/location-and-hours`, `lib/hours.ts`, `components/locations/location-map.tsx` |
| Table reservations: the reservation service's widget (`/reservierungen` · `/reservations`), when the module is on | `app/reservations`, `components/reservations` |
| Gift cards: purchase into the shop's checkout and balance check, as Server Actions (`/gutscheine` · `/gift-cards`), when the module is on | `app/gift-cards`, `hooks/use-gift-card-*`, `lib/gift-cards.ts` |
| The online shop under `/menu` (when the module is on): the menu ("Speisekarte") opens there, the site has no menu page of its own; every shop link is `/menu/<shop path>` | `proxy.ts`, `lib/menu-route.ts`, `lib/navigation.ts` |
| Apple Pay's domain-association file: without it Apple Pay fails under `/menu` on the restaurant's domain | `app/.well-known/apple-developer-merchantid-domain-association/route.ts` |
| Paths in the site's language: the pages above live in English folders and show under the language's path | `lib/localized-routes.ts`, `proxy.ts` |
| The template version: `package.json`'s `"version"` (x.y.z), exported as `SITE_TEMPLATE_VERSION`; a build reads it from `package.json` at the template commit it builds from and Website Studio records it. **Rule:** an MR that adds something a backend capability needs bumps the minor version, and `SEO_PAGES_MIN_TEMPLATE_VERSION` (Website Studio backend) names the first version that has it. 0.2.0 is the first with the dish pages and the home FAQ | `package.json`, `lib/template-version.ts` |
| The site API client | `lib/studio-api.ts`, `lib/config.ts` |
| DE/EN switch: the header's `<LanguageSwitch />` (the site's language and the other of German and English) and `<PageTranslation />`, which translates the visible text in the browser through `POST /translations`; the choice is kept in localStorage and a cookie, `<html lang>` follows it, `/menu` opens the shop in it; the server HTML (what search engines see) stays in the site's language, no `/en` paths | `components/site/language-switch.tsx`, `components/site/page-translation.tsx`, `lib/translation.ts` |
| Promo bar: the restaurant's active promo codes at the top of every page, linking to `/menu`, closed for the visit with its × (sessionStorage); nothing while the online shop is off or there is no code; a neutral default look, restyle it freely | `components/site/promo-bar.tsx`, `components/site/promo-bar-view.tsx`, `lib/promo-bar.ts` |
| Social profiles: an icon link per set network (Instagram, Facebook, TikTok) in the footer and the menu, and the restaurant JSON-LD's `sameAs`; nothing when none is set | `components/site/social-links.tsx`, `lib/socials.ts`, `lib/restaurant-json-ld.ts` |
| SEO base: metadata (each page's tags from `GET /page-meta`; the site's title template, verification codes, X card, category and image preview from the project's `meta`; the one share image `og_image_url`; the favicon, also as Apple touch icon; the iOS app banner), sitemap (the template's pages plus every page registered in `/page-meta`), robots, Restaurant JSON-LD, 404 | `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, `components/site/restaurant-json-ld.tsx`, `app/not-found.tsx` |

## For v0: keep, design, add

The rules for each module (when it is on, what it shows, how it is set up) are Max's (the agent's module skills);
this template holds their current working implementation. Logic lives in `lib/` and `hooks/`, the pages are
unstyled default markup: replace any page's markup freely, keep its data, hooks and actions.

- **Keep** the files above working: restyle them freely, never remove a legal page, the language switch (never build another one), the social links (`<SocialLinks />`), the banner, its two equally
  prominent buttons, the footer's `<LegalLinks />`, the promo bar (`<PromoBar />`, its `/menu` link, close button and dismissal), the consent gate around embeds, `app/.well-known`, or `proxy.ts`.
- **Design** the header, footer, home page and the site's own pages like the inspiration.
- **Name every new page's path in the site's language** (SEO): on a German site `app/kontakt`, `app/ueber-uns`,
  never `app/contact`. Max registers it in Website Studio (`page_meta_update`), which puts it in the sitemap and the
  SEO tab; never hard-code meta tags or sitemap entries.
- The legal pages stay `noindex` and out of the sitemap; the coupons page and the dish pages stay out of the navigation.
- Style `/tags/[slug]` on `/tags/preview` (draft deployments only: it answers 404 in production); never link it.
- Every FAQ goes through `FaqBlock` (FAQPage JSON-LD via `faqPageJsonLd()`, which escapes `<`). Keep `<SiteFaq />` on
  the home page; a home FAQ of your own goes into it as `extraItems`, never as a second FAQ block.
- Give each of the home's own FAQ items that answers a standard question its `key`: `"known_for"` (what the
  restaurant is known for, recommends or is popular for: the dish links go under it), `"meals"` (what food it serves),
  `"service"` (whether it delivers or offers takeout) or `"areas"` (where it delivers). With `key` that standard
  question is never added twice, whatever the wording; leave `key` out for every other question (a detail such as
  "Do you deliver to Bonn?" or "Liefert ihr auch abends?" is its own question, and the standard one stays). Example:
  `<SiteFaq extraItems={[{ key: "service", question: "Do you deliver?", answer: "Yes, until 10 pm." }]} />`.
- **Addresses and names stay as stored** in every language: render a location's address (footer, contact, location
  sections) in an `<address>` element, which the DE/EN switch never translates, and mark every stored name (the
  restaurant's in the header and footer, a location's, a person's) and any other fixed text (a code in a sentence)
  `translate="no"`. The root layout's `<PageTranslation keep>` also keeps the restaurant's street, postcode, city and
  names (restaurant, locations, the imprint's legal name and owner) wherever they show.
- **SEO optimization** happens in Website Studio, not in code: page tags (`page_meta_update`), the site's tags
  (`site_meta_update`) and the coupons page's texts (`seo_page_update`). Wrap videos, iframes and third-party widgets in
  `<ConsentGate category="embedded_media">`.
- Restaurant data always comes from `lib/studio-api.ts`; never hard-code it. Every page's `generateMetadata` goes
  through `pageMetadata()` (lib/seo.ts), so Website Studio's tags for its path apply; `app/layout.tsx` keeps
  `siteMetadata()`.

## Settings

Env vars (set by Studio on the Vercel project) win over `lib/site-defaults.ts` (written by Studio for the v0 preview):
`NEXT_PUBLIC_STUDIO_API_URL`, `NEXT_PUBLIC_PROJECT_UUID`, `NEXT_PUBLIC_SITE_LANGUAGE`, `NEXT_PUBLIC_SITE_MODULES`
(e.g. `online_shop,reservations`), `ONLINE_SHOP_EMBED_ORIGIN`, `ONLINE_SHOP_EMBED_DOMAIN`, `NEXT_PUBLIC_UMAMI_SCRIPT_URL`.

## Develop

```bash
pnpm install
pnpm test        # unit tests (consent, inline markup, paths, /menu, hours, gift cards, dish pages against tests/fixtures/site-api, the click-through home → dish pages → sitemap against the site API recorded after real ticks)
pnpm typecheck
NEXT_PUBLIC_STUDIO_API_URL=http://localhost:8095 NEXT_PUBLIC_PROJECT_UUID=<project uuid> pnpm dev
```

The legal texts themselves live in the Website Studio backend (`resources/legal`, `GET /api/projects/{uuid}/legal`).
