import Image from "next/image"

import { ButtonLink } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { MEDIA } from "@/lib/media"
import { ORDER_PATH } from "@/lib/site-links"

const STYLES = [
  {
    label: "Biang Biang Style",
    text: "Intensiver und herzhafter: breite Nudeln, Knoblauch, Chili und unsere Wencheng-Soße.",
    image: MEDIA.bowlBiang,
    tone: "bg-primary text-background border-primary",
  },
  {
    label: "Wen Cheng Style",
    text: "Mild, süßer und weniger ölig: mit Tomaten-Knoblauch-Soße, Pickles und Koriander.",
    image: MEDIA.bowlMild,
    tone: "bg-secondary text-background border-secondary",
  },
]

export function TwoStyles({ shop }: { shop: boolean }) {
  return (
    <section className="bg-soft py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-9">
        <Reveal>
          <h2 className="max-w-4xl text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">Eine Nudel, zwei Styles</h2>
          <p className="mt-6 max-w-3xl text-lg text-muted md:text-xl">
            Biang-Biang-Nudeln stammen aus Shanxi: ein Teigband, von Hand gezogen, bis es breit, zäh und herrlich saftig ist. In unserer Show-Küche
            siehst du, wie jede Portion frisch entsteht. Danach wählst du deinen Style und deine Schärfe.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {STYLES.map((style, index) => (
            <Reveal key={style.label} delay={index * 120}>
              <article
                className={`group flex h-full flex-col overflow-hidden rounded-lg border-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] ${style.tone}`}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-white">
                  <Image
                    src={style.image.src}
                    alt={style.image.alt}
                    fill
                    sizes="(min-width: 768px) 560px, 100vw"
                    className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6 md:p-8">
                  <h3 className="text-2xl font-extrabold uppercase sm:text-3xl md:text-4xl">{style.label}</h3>
                  <p className="mt-3 text-lg opacity-90">{style.text}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
        {shop ? (
          <Reveal className="mt-10">
            <ButtonLink href={ORDER_PATH} size="lg">
              Volles Menü
            </ButtonLink>
          </Reveal>
        ) : null}
      </div>
    </section>
  )
}
