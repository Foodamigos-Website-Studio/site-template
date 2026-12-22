// Locations and opening hours: every location with its address, phone, email, today's status, the week's hours, a
// route link and the map (after consent). Data from the site API; unstyled default markup v0 may replace, keeping the
// data and helpers (lib/hours.ts, LocationMap).
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { LocationMap } from "@/components/locations/location-map"
import { SITE_LANGUAGE } from "@/lib/config"
import { fullAddress, isOpenNow, mapsUrl, weekHours } from "@/lib/hours"
import { hoursLabel } from "@/lib/hours-label"
import { localizedPath } from "@/lib/localized-routes"
import { pageMetadata } from "@/lib/seo"
import { getCompanies, getLegal, getProject } from "@/lib/studio-api"

export async function generateMetadata(): Promise<Metadata> {
  const [project, companies] = await Promise.all([getProject(), getCompanies()])
  const city = companies?.[0]?.city ?? ""
  return pageMetadata({
    title: [project?.name, city].filter(Boolean).join(" – "),
    description: [project?.name, city, project?.tagline].filter(Boolean).join(" · "),
    path: localizedPath("location-and-hours", SITE_LANGUAGE),
  })
}

export default async function LocationsPage() {
  const [project, companies, legal] = await Promise.all([getProject(), getCompanies(), getLegal()])
  if (!companies?.length) notFound()
  return (
    <section data-slot="locations" className="mx-auto max-w-7xl px-5 py-12 md:px-9 md:py-20">
      <h1 className="text-5xl font-extrabold sm:text-6xl lg:text-7xl">
        Unsere <span className="text-primary">Standorte</span> in Berlin
      </h1>
      <p className="mt-6 max-w-3xl text-lg text-muted md:text-xl">
        Handgezogene Nudeln von {project?.name}: Adresse, Öffnungszeiten und Route zu jedem Standort. Vegetarisch, vegan und scharf nach Wahl.
      </p>
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
      {companies.map((company) => {
        const address = fullAddress(company)
        const open = isOpenNow(company.opening_hours, company.timezone)
        return (
          <article
            key={company.uuid}
            data-slot="location"
            data-open={open || undefined}
            className="flex flex-col gap-4 rounded-lg border-2 border-foreground p-6 md:p-8 [&_a]:font-semibold [&_dl>div]:flex [&_dl>div]:justify-between [&_dl>div]:border-b [&_dl>div]:border-line [&_dl>div]:py-2 [&_dt]:font-semibold"
          >
            <div className="flex flex-wrap content-start items-start justify-between gap-3 lg:min-h-[9.5rem]">
              <h2 translate="no" className="text-3xl font-extrabold md:text-4xl">{company.name}</h2>
              <span className={`rounded-lg px-3 py-1 text-sm font-bold ${open ? "bg-primary text-background" : "bg-soft text-muted"}`}>
                {open ? "Jetzt geöffnet" : "Geschlossen"}
              </span>
            </div>
            {/* The address stays as stored in every language (SV.QF1.3): never translated, by the DE/EN switch or the browser. */}
            <address translate="no">
              {address}
              {company.phone_number ? (
                <>
                  <br />
                  <a href={`tel:${company.phone_number.replace(/\s+/g, "")}`}>{company.phone_number}</a>
                </>
              ) : null}
              {company.email ? (
                <>
                  <br />
                  <a href={`mailto:${company.email}`}>{company.email}</a>
                </>
              ) : null}
            </address>
            <dl data-slot="hours">
              {weekHours(company.opening_hours, SITE_LANGUAGE).map((day) => (
                <div key={day.day}>
                  <dt>{day.name}</dt>
                  <dd>{day.ranges.length ? hoursLabel(day.ranges) : "–"}</dd>
                </div>
              ))}
            </dl>
            {address ? (
              <a href={mapsUrl(address)} target="_blank" rel="noopener noreferrer" data-slot="route-link" className="text-primary underline-offset-4 hover:underline">
                Route mit Google Maps
              </a>
            ) : null}
            <div className="flex min-h-60 flex-col items-center justify-center gap-3 overflow-hidden rounded-lg bg-soft p-6 text-center [&:has(iframe)]:p-0 [&:has(iframe)>p]:hidden [&_button]:font-semibold [&_button]:text-primary [&_button]:underline [&_iframe]:h-60 [&_iframe]:w-full">
              <p className="text-muted">Die Karte wird nach deiner Zustimmung zu Cookies geladen.</p>
              <LocationMap
                apiKey={project?.google_maps_api_key}
                address={address}
                language={SITE_LANGUAGE}
                title={company.name}
                consentLabel={legal?.consent_banner.settings ?? ""}
              />
            </div>
          </article>
        )
      })}
      </div>
    </section>
  )
}
