import Image from "next/image"

import { ButtonLink } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { MEDIA } from "@/lib/media"
import { ORDER_PATH, RESERVATIONS_PATH } from "@/lib/site-links"

export function Hero({ shop, reserve }: { shop: boolean; reserve: boolean }) {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 md:px-9 md:py-20 lg:grid-cols-2 lg:gap-14">
      <Reveal>
        <p className="mb-5 inline-block rounded-lg bg-primary px-3 py-1.5 text-sm font-bold tracking-[0.18em] text-background uppercase">
          Handgezogene Nudeln
        </p>
        <h1 className="text-5xl font-extrabold text-balance sm:text-6xl lg:text-7xl">
          Wen Cheng: <span className="text-primary">Handgezogene Nudeln</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted md:text-xl">
          Authentische Biang-Biang-Nudeln, frisch gezogen in unserer Show-Küche in Berlin. Breit, kernig und genau so scharf, wie du es magst.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {shop ? (
            <ButtonLink href={ORDER_PATH} size="lg">
              Jetzt bestellen
            </ButtonLink>
          ) : null}
          {reserve ? (
            <ButtonLink href={RESERVATIONS_PATH} variant="dark" size="lg">
              Tisch reservieren
            </ButtonLink>
          ) : null}
        </div>
      </Reveal>
      <Reveal delay={150}>
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg lg:aspect-[4/5]">
          <Image src={MEDIA.spread.src} alt={MEDIA.spread.alt} fill priority sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
        </div>
      </Reveal>
    </section>
  )
}
