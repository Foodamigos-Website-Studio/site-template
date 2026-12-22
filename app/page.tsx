// Keep <SiteFaq />: the FAQ Max writes, with "What are you known for?" linking the dish pages.
import type { Metadata } from "next"

import { CtaBand } from "@/components/home/cta-band"
import { Hero } from "@/components/home/hero"
import { Highlights } from "@/components/home/highlights"
import { Rumors } from "@/components/home/rumors"
import { TwoStyles } from "@/components/home/two-styles"
import { Visit } from "@/components/home/visit"
import { SiteFaq } from "@/components/seo/site-faq"
import { onlineShopOn } from "@/lib/modules"
import { reservationsAvailable } from "@/lib/site-links"
import { pageMetadata } from "@/lib/seo"
import { getProject } from "@/lib/studio-api"

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Wen Cheng – Handgezogene Nudeln in Berlin",
    description:
      "Wen Cheng in Berlin: handgezogene Biang-Biang-Nudeln, Bao Buns und Sichuan-Klassiker, auch vegetarisch und vegan. Scharf nach Wahl, vor Ort oder online bestellen.",
    path: "/",
  })
}

export default async function Home() {
  const project = await getProject()
  const shop = onlineShopOn(project)
  const reserve = reservationsAvailable(project)
  return (
    <>
      <Hero shop={shop} reserve={reserve} />
      <TwoStyles shop={shop} />
      <Highlights />
      <Visit shop={shop} />
      <Rumors />
      <div className="mx-auto max-w-4xl px-5 py-16 empty:hidden md:px-9">
        <SiteFaq />
      </div>
      <CtaBand shop={shop} reserve={reserve} />
    </>
  )
}
