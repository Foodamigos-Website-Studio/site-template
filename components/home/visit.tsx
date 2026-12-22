import { ButtonLink } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { fullAddress, localTime, mapsUrl, weekHours } from "@/lib/hours"
import { hoursLabel } from "@/lib/hours-label"
import { LOCATIONS_PATH, ORDER_PATH } from "@/lib/site-links"
import { getCompanies } from "@/lib/studio-api"

export async function Visit({ shop }: { shop: boolean }) {
  const companies = (await getCompanies()) ?? []
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-9 md:py-24">
      <Reveal>
        <h2 className="max-w-4xl text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">Möchtest du vorbeikommen?</h2>
        <p className="mt-6 max-w-3xl text-lg text-muted md:text-xl">
          Komm in unsere Nudelbar mit offener Küche, setz dich an den Gehweg oder auf die Terrasse und genieß die Big-City-Vibes. Lieber zu Hause? Dann
          bestell online zum Mitnehmen oder lass dir die Nudeln liefern.
        </p>
      </Reveal>
      <ul className="mt-10 grid gap-5 md:grid-cols-2">
        {companies.map((company, index) => {
          const address = fullAddress(company)
          const today = weekHours(company.opening_hours, "de").find((d) => d.day === localTime(new Date(), company.timezone).day)
          return (
            <li key={company.uuid}>
              <Reveal delay={index * 120} className="h-full">
                <article className="flex h-full flex-col gap-3 rounded-lg border-2 border-secondary p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary md:p-8">
                  <h3 translate="no" className="text-2xl font-extrabold text-secondary sm:text-3xl">
                    {company.name}
                  </h3>
                  <p translate="no">{address}</p>
                  {today ? (
                    <p className="font-semibold">
                      Heute ({today.name}): {hoursLabel(today.ranges, true)}
                    </p>
                  ) : null}
                  <a href={mapsUrl(address)} target="_blank" rel="noopener noreferrer" className="mt-auto font-bold text-primary underline-offset-4 hover:underline">
                    Route
                  </a>
                </article>
              </Reveal>
            </li>
          )
        })}
      </ul>
      <Reveal className="mt-10 flex flex-wrap gap-3">
        <ButtonLink href={LOCATIONS_PATH} size="lg">
          Alle Standorte
        </ButtonLink>
        {shop ? (
          <ButtonLink href={ORDER_PATH} variant="outline" size="lg">
            Online bestellen
          </ButtonLink>
        ) : null}
      </Reveal>
    </section>
  )
}
