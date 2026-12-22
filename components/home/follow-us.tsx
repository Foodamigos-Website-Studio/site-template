import Image from "next/image"
import type { ReactNode } from "react"

import { buttonClass } from "@/components/ui/button-link"
import { Reveal } from "@/components/ui/reveal"
import { MEDIA } from "@/lib/media"
import { socialLinks, type SocialNetwork } from "@/lib/socials"

const ICONS: Record<SocialNetwork, ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.25" fill="currentColor" />
    </>
  ),
  facebook: <path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v7h4v-7H17l.5-4h-4V8.8c0-.5.3-.8.5-.8Z" />,
  tiktok: <path fill="currentColor" d="M16.5 3c.4 2.2 1.8 3.6 4 3.9v3.3c-1.5 0-2.9-.4-4-1.2v6.3a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.1v3.4a2.5 2.5 0 1 0 1.6 2.3V3h3.3Z" />,
}

const POSTS = [MEDIA.handBowl, MEDIA.spread, MEDIA.baoTable, MEDIA.noodlePull, MEDIA.bowlBiang, MEDIA.bowlMild]

function handle(href: string) {
  const part = new URL(href).pathname.split("/").filter(Boolean)[0]
  return part ? `@${part.replace(/^@/, "")}` : null
}

export function FollowUs({ socials }: { socials: Record<string, string> | null | undefined }) {
  const links = socialLinks(socials)
  if (links.length === 0) return null
  const first = links[0]
  const name = handle(first.href)

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-9 md:py-24">
      <Reveal>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-4xl font-extrabold break-words sm:text-6xl lg:text-7xl">Folge uns</h2>
            <p className="mt-6 text-lg text-muted md:text-xl">
              Frisch gezogene Nudeln, dampfende Bao Buns und Einblicke aus der Show-Küche: Folge uns und verpass keinen Teller.
              {name ? (
                <>
                  {" "}
                  <span translate="no" className="font-bold text-primary">
                    {name}
                  </span>
                </>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {links.map((link, index) => (
              <a
                key={link.network}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass(index === 0 ? "primary" : "outline", "lg")}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
                  {ICONS[link.network]}
                </svg>
                Auf {link.label} folgen
              </a>
            ))}
          </div>
        </div>
      </Reveal>
      <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {POSTS.map((image, index) => (
          <li key={image.src}>
            <Reveal delay={(index % 3) * 100}>
              <a
                href={first.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${first.label}: ${image.alt}`}
                className="group relative block aspect-square overflow-hidden rounded-lg border-2 border-line"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(min-width: 1024px) 380px, (min-width: 768px) 33vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 grid place-items-center bg-primary/70 text-background opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true" focusable="false">
                    {ICONS[first.network]}
                  </svg>
                </span>
              </a>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
