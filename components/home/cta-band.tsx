import { ButtonLink } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { ORDER_PATH, RESERVATIONS_PATH } from "@/lib/site-links"

export function CtaBand({ shop, reserve, heading = "Hunger auf handgezogene Nudeln?" }: { shop: boolean; reserve: boolean; heading?: string }) {
  if (!shop && !reserve) return null
  return (
    <section className="bg-primary text-background">
      <Reveal className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-16 md:px-9 md:py-24 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="max-w-3xl text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">{heading}</h2>
        <div className="flex flex-wrap gap-3">
          {reserve ? (
            <ButtonLink href={RESERVATIONS_PATH} variant="inverted" size="lg">
              Tisch reservieren
            </ButtonLink>
          ) : null}
          {shop ? (
            <ButtonLink href={ORDER_PATH} variant={reserve ? "ghost-inverted" : "inverted"} size="lg">
              Online bestellen
            </ButtonLink>
          ) : null}
        </div>
      </Reveal>
    </section>
  )
}
