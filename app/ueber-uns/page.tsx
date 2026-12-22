import type { Metadata } from "next"
import Image from "next/image"

import { CtaBand } from "@/components/home/cta-band"
import { Reveal } from "@/components/ui/reveal"
import { MEDIA } from "@/lib/media"
import { onlineShopOn } from "@/lib/modules"
import { pageMetadata } from "@/lib/seo"
import { reservationsAvailable } from "@/lib/site-links"
import { getProject } from "@/lib/studio-api"

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Wen Cheng – Über uns, Nudelbar in Berlin",
    description:
      "Rui, Peng und Valentin eröffneten Wen Cheng 2021 in Berlin: handgezogene Biang-Biang-Nudeln, Bao Buns, vegetarisch und vegan, ausgezeichnet als Bester Kiez-Restaurant.",
    path: "/ueber-uns",
  })
}

const VALUES = [
  { title: "Authentizität", text: "Echte Rezepte, echte Handarbeit: Jede Nudel wird von Hand gezogen, so wie sie in Shanxi gegessen wird." },
  { title: "Qualität", text: "Frische Zutaten, kräftige Soßen und Schärfe nach Wahl. Wir kochen nur, was wir selbst gern essen." },
  { title: "Menschen durch Essen zusammenbringen", text: "Offene Küche, lange Tische und gute Laune: Bei uns sitzen Berliner, Touristen, Paare und Familien zusammen." },
]

export default async function AboutPage() {
  const project = await getProject()
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-9 md:py-20">
        <Reveal>
          <p className="mb-5 inline-block rounded-lg bg-primary px-3 py-1.5 text-sm font-bold tracking-[0.18em] text-background uppercase">Über uns</p>
          <h1 className="max-w-5xl text-5xl font-extrabold sm:text-6xl lg:text-7xl">
            Nudeln, Teig und <span className="text-primary">viel Herz</span>
          </h1>
        </Reveal>
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="space-y-5 text-lg text-muted md:text-xl">
              <p>
                2021 eröffneten Rui, Peng und ihr Partner Valentin Wen Cheng in Berlin. Ihre Idee: handgezogene Biang-Biang-Nudeln, wie sie in Shanxi
                gegessen werden, in einer lässigen, lebendigen Nudelbar mit offener Küche.
              </p>
              <p>
                {project?.about ??
                  "Heute gibt es Wen Cheng an mehreren Standorten, unter anderem an der Schönhauser Allee und in der Simon-Dach-Straße. Ob vor Ort, zum Mitnehmen oder geliefert: Du wählst deinen Style und deine Schärfe."}
              </p>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg">
              <Image src={MEDIA.dough.src} alt={MEDIA.dough.alt} fill priority sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-soft py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-9">
          <Reveal>
            <h2 className="text-4xl font-extrabold sm:text-6xl">Wofür wir stehen</h2>
          </Reveal>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {VALUES.map((value, index) => (
              <li key={value.title}>
                <Reveal delay={index * 120} className="h-full">
                  <article className="h-full rounded-lg border-2 border-foreground bg-background p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary md:p-8">
                    <h3 className="text-2xl font-extrabold sm:text-3xl">{value.title}</h3>
                    <p className="mt-3 text-muted">{value.text}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:px-9 md:py-24 lg:grid-cols-2">
        <Reveal>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
            <Image src={MEDIA.ingredients.src} alt={MEDIA.ingredients.alt} fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
          </div>
        </Reveal>
        <Reveal delay={150}>
          <p className="mb-4 inline-block rounded-lg bg-primary px-3 py-1.5 text-sm font-bold tracking-[0.18em] text-background uppercase">Auszeichnung</p>
          <h2 className="text-4xl font-extrabold sm:text-6xl">Bester Kiez-Restaurant Berlins</h2>
          <p className="mt-6 text-lg text-muted md:text-xl">
            2022 zeichneten uns die Berliner Meisterköche als „Bester Kiez-Restaurant Berlins“ aus. Wir freuen uns darüber, vor allem aber über jeden Gast,
            der wiederkommt: Chili, Sichuan-Pfeffer, Knoblauch und Frühlingszwiebeln, mehr braucht gutes Essen oft nicht.
          </p>
        </Reveal>
      </section>

      <CtaBand shop={onlineShopOn(project)} reserve={reservationsAvailable(project)} heading="Probier es selbst." />
    </>
  )
}
