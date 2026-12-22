import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Outfit } from "next/font/google"
import { cookies } from "next/headers"
import type { ReactNode } from "react"

import { Analytics } from "@/components/consent/analytics"
import { ConsentBanner } from "@/components/consent/consent-banner"
import { ConsentProvider } from "@/components/consent/consent-provider"
import { MobileOrderBar } from "@/components/site/mobile-order-bar"
import { PageLoader } from "@/components/site/page-loader"
import { PageTranslation } from "@/components/site/page-translation"
import { PromoBar } from "@/components/site/promo-bar"
import { RestaurantJsonLd } from "@/components/site/restaurant-json-ld"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { VipPopup } from "@/components/site/vip-popup"
import { SITE_LANGUAGE } from "@/lib/config"
import { CONSENT_COOKIE, consentFromCookie } from "@/lib/consent"
import { onlineShopOn } from "@/lib/modules"
import { getSiteUrl, siteMetadata } from "@/lib/seo"
import { getCompanies, getLegal, getProject } from "@/lib/studio-api"
import { addressTexts, nameTexts } from "@/lib/translation"

import "./globals.css"

const headingFont = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-heading", weight: ["700", "800"], display: "swap" })
const bodyFont = Outfit({ subsets: ["latin"], variable: "--font-body", display: "swap" })

export const viewport: Viewport = { themeColor: "#e81d1d", width: "device-width", initialScale: 1 }

export async function generateMetadata(): Promise<Metadata> {
  const [project, origin] = await Promise.all([getProject(), getSiteUrl()])
  return siteMetadata(project, origin)
}

// Keep the ConsentProvider, ConsentBanner, Analytics and RestaurantJsonLd: they are the site's legal and SEO base, the
// PageLoader, which shows that the next page is loading, the PromoBar above the header (F-PB) and the PageTranslation
// behind the header's DE/EN switch, which keeps the restaurant's addresses (SV.QF1.3) and names (SV.QF2.1) as stored.
export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [cookieStore, legal, project, companies] = await Promise.all([cookies(), getLegal(), getProject(), getCompanies()])
  const consent = consentFromCookie(`${CONSENT_COOKIE}=${cookieStore.get(CONSENT_COOKIE)?.value ?? ""}`)
  const shop = onlineShopOn(project)
  return (
    <html lang={SITE_LANGUAGE} className={`${headingFont.variable} ${bodyFont.variable} bg-background`}>
      <body className={`font-sans ${shop ? "pb-[76px] md:pb-0" : ""}`}>
        <PageLoader />
        <ConsentProvider initial={consent}>
          <PromoBar />
          <SiteHeader />
          <main id="content">{children}</main>
          <SiteFooter />
          {shop ? <MobileOrderBar /> : null}
          <VipPopup currency={companies?.[0]?.currency ?? "EUR"} />
          <ConsentBanner texts={legal?.consent_banner ?? null} />
          <Analytics umamiWebsiteId={project?.umami_website_id} />
        </ConsentProvider>
        <RestaurantJsonLd />
        <PageTranslation keep={[...addressTexts(companies ?? []), ...nameTexts(project, companies ?? [])]} />
      </body>
    </html>
  )
}
