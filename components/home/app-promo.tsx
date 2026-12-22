import Image from "next/image"

import { ButtonLink } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { ORDER_PATH } from "@/lib/site-links"

const POINTS = ["Bestellen in wenigen Taps", "Deine Lieblingsnudeln immer griffbereit", "Zum Mitnehmen oder geliefert, scharf nach Wahl"]

export function AppPromo({ shop, logoUrl, name }: { shop: boolean; logoUrl?: string | null; name: string }) {
  return (
    <section className="overflow-hidden bg-secondary text-background">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 md:px-9 md:py-24 lg:grid-cols-2">
        <Reveal>
          <p className="mb-5 inline-block rounded-lg bg-background px-3 py-1.5 text-sm font-bold tracking-[0.18em] text-secondary uppercase">Die App</p>
          <h2 className="max-w-2xl text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">Lade unsere App herunter</h2>
          <p className="mt-6 max-w-xl text-lg opacity-90 md:text-xl">
            Mit der {name}-App bestellst du noch einfacher: Gericht wählen, Schärfe einstellen, fertig. So sind handgezogene Nudeln nur ein paar Taps entfernt.
          </p>
          <ul className="mt-6 space-y-3 text-lg font-semibold">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3">
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
          {shop ? (
            <div className="mt-9">
              <ButtonLink href={ORDER_PATH} variant="inverted" size="lg">
                Jetzt bestellen
              </ButtonLink>
            </div>
          ) : null}
        </Reveal>

        <Reveal delay={150} className="flex justify-center">
          <div className="relative">
            <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-primary/40 blur-3xl" />
            <div className="relative h-[520px] w-[256px] rotate-[5deg] rounded-[2.75rem] border-[10px] border-black bg-black shadow-[0_40px_80px_-20px_rgb(0_0_0/0.6)] sm:h-[560px] sm:w-[276px]">
              <div className="relative flex h-full flex-col items-center overflow-hidden rounded-[2.1rem] bg-primary text-background">
                <div aria-hidden="true" className="absolute top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
                <div className="mt-24 flex flex-1 flex-col items-center">
                  {logoUrl ? (
                    <Image src={logoUrl} alt={`${name} Logo`} width={160} height={160} unoptimized className="size-32 rounded-[1.75rem] shadow-[0_16px_32px_-12px_rgb(0_0_0/0.5)]" />
                  ) : (
                    <span className="grid size-32 place-items-center rounded-[1.75rem] bg-background text-4xl font-extrabold text-primary">{name.slice(0, 2)}</span>
                  )}
                  <p translate="no" className="mt-6 font-display text-3xl font-extrabold tracking-tight">
                    {name}
                  </p>
                  <p className="mt-1 text-sm font-semibold opacity-90">Handgezogene Nudeln</p>
                </div>
                <div className="mb-8 w-[78%] rounded-lg bg-background py-3 text-center text-sm font-bold text-primary">Jetzt bestellen</div>
                <div aria-hidden="true" className="mb-2.5 h-1 w-24 rounded-full bg-background/70" />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
