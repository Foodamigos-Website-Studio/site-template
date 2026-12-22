import { Reveal } from "@/components/ui/reveal"
import { getCompanies } from "@/lib/studio-api"

const dateFormat = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Berlin" })

function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} von 5 Sternen`} className="text-lg tracking-widest text-primary">
      {"★".repeat(Math.round(rating))}
      <span className="text-line">{"★".repeat(5 - Math.round(rating))}</span>
    </span>
  )
}

export async function Rumors() {
  const companies = (await getCompanies()) ?? []
  const reviews = companies
    .flatMap((c) => c.google_place?.reviews ?? [])
    .filter((r) => r.rating >= 4 && r.text.trim().length > 0 && r.text.trim().length <= 320)
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
    .slice(0, 3)
  const places = companies.map((c) => c.google_place).filter((p) => p?.rating != null)
  const total = places.reduce((sum, p) => sum + (p?.rates_count ?? 0), 0)
  const average = total > 0 ? places.reduce((sum, p) => sum + (p?.rating ?? 0) * (p?.rates_count ?? 0), 0) / total : null

  return (
    <section className="bg-soft-blue py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-9">
        <Reveal>
          <h2 className="text-4xl font-extrabold break-words text-secondary sm:text-6xl lg:text-7xl">Die Gerüchteküche!</h2>
          <p className="mt-6 max-w-3xl text-lg text-muted md:text-xl">
            Danke an alle Gäste und Fans, die unsere Nudeln lieben, weitererzählen und jede Woche wiederkommen. Ihr seid der Grund, warum wir jeden Tag
            Teig ziehen.
          </p>
          {average ? (
            <p className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-lg bg-background px-4 py-2 font-bold">
              <span className="text-2xl text-secondary">{average.toLocaleString("de-DE", { maximumFractionDigits: 1 })}</span>
              <Stars rating={average} />
              <span className="text-sm font-semibold text-muted">{total.toLocaleString("de-DE")} Google-Bewertungen</span>
            </p>
          ) : null}
        </Reveal>
        {reviews.length > 0 ? (
          <ul className="mt-10 grid gap-5 lg:grid-cols-3">
            {reviews.map((review, index) => (
              <li key={`${review.author_name}-${review.published_at}`}>
                <Reveal delay={index * 120} className="h-full">
                  <figure className="flex h-full flex-col gap-4 rounded-lg border-2 border-line bg-background p-6 transition-all duration-200 hover:-translate-y-1 hover:border-secondary">
                    <Stars rating={review.rating} />
                    <blockquote className="text-base">{review.text}</blockquote>
                    <figcaption className="mt-auto text-sm font-semibold">
                      {review.author_name}
                      <span className="font-normal text-muted"> · {dateFormat.format(new Date(review.published_at))}</span>
                    </figcaption>
                  </figure>
                </Reveal>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}
