// Keep <SiteFaq />: the FAQ Max writes, with "What are you known for?" linking the dish pages.
import type { Metadata } from "next"

import { AppPromo } from "@/components/home/app-promo"
import { Dishes } from "@/components/home/dishes"
import { FollowUs } from "@/components/home/follow-us"
import { Hero } from "@/components/home/hero"
import { MarqueeBanner } from "@/components/home/marquee-banner"
import { Rumors } from "@/components/home/rumors"
import { TwoStyles } from "@/components/home/two-styles"
import { Visit } from "@/components/home/visit"
import { SiteFaq } from "@/components/seo/site-faq"
import { ButtonLink } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { onlineShopOn } from "@/lib/modules"
import { pageMetadata } from "@/lib/seo"
import { ABOUT_PATH, reservationsAvailable } from "@/lib/site-links"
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
      <MarqueeBanner />
      <TwoStyles shop={shop} />
      <Dishes />
      <Visit shop={shop} />
      <MarqueeBanner />
      <Rumors />
      <AppPromo shop={shop} logoUrl={project?.logo_url} name={project?.name ?? "Wen Cheng"} />
      <div className="mx-auto max-w-4xl px-5 py-16 empty:hidden md:px-9">
        <SiteFaq />
      </div>
      <section className="bg-primary text-background">
        <Reveal className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-16 md:px-9 md:py-24 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">Lerne uns kennen</h2>
            <p className="mt-5 text-lg md:text-xl">Rui, Peng und Valentin ziehen seit 2021 in Berlin Nudeln von Hand. Das ist unsere Geschichte.</p>
          </div>
          <ButtonLink href={ABOUT_PATH} variant="inverted" size="lg">
            Über uns
          </ButtonLink>
        </Reveal>
      </section>
      <FollowUs socials={project?.socials} />
    </>
  )
}
