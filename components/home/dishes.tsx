import Image from "next/image"

import { Reveal } from "@/components/ui/reveal"
import { MEDIA } from "@/lib/media"

const SHOTS = [
  { image: MEDIA.handBowl, caption: "Frisch gezogen" },
  { image: MEDIA.noodlePull, caption: "Breit, kernig, scharf" },
  { image: MEDIA.baoTable, caption: "Bao Buns, frisch gedämpft" },
]

export function Dishes() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-9 md:py-24">
      <Reveal>
        <h2 className="max-w-4xl text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">Frisch auf den Tisch</h2>
        <p className="mt-6 max-w-3xl text-lg text-muted md:text-xl">
          Nudeln, die vor deinen Augen entstehen, Bao Buns mit knusprigem Chicken und Gurken, die ordentlich Schärfe mitbringen. So sieht ein Abend bei uns aus.
        </p>
      </Reveal>
      <ul className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0">
        {SHOTS.map((shot, index) => (
          <li key={shot.caption} className="w-[78%] shrink-0 snap-center sm:w-auto">
            <Reveal delay={index * 120}>
              <figure className="group relative aspect-[4/5] overflow-hidden rounded-lg border-2 border-line">
                <Image
                  src={shot.image.src}
                  alt={shot.image.alt}
                  fill
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 33vw, 78vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <figcaption className="absolute bottom-3 left-3 rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-background">{shot.caption}</figcaption>
              </figure>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
