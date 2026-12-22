import Image from "next/image"
import Link from "next/link"

import { LanguageSwitch } from "@/components/site/language-switch"
import { MobileMenu } from "@/components/site/mobile-menu"
import { SocialLinks } from "@/components/site/social-links"
import { ButtonLink } from "@/components/ui/button-link"
import { onlineShopOn } from "@/lib/modules"
import { MAIN_NAV, ORDER_PATH, RESERVATIONS_PATH, reservationsAvailable } from "@/lib/site-links"
import { getProject } from "@/lib/studio-api"

export async function SiteHeader() {
  const project = await getProject()
  const shop = onlineShopOn(project)
  const reserve = reservationsAvailable(project)
  const nav = MAIN_NAV.filter((item) => shop || item.href !== ORDER_PATH)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:h-20 md:px-9">
        <Link href="/" translate="no" className="flex items-center gap-3 font-display text-xl font-extrabold tracking-tight">
          {project?.logo_url ? (
            <Image src={project.logo_url} alt="" width={44} height={44} unoptimized className="size-10 rounded-lg md:size-11" />
          ) : null}
          <span>{project?.name ?? "Wen Cheng"}</span>
        </Link>

        <nav aria-label="Hauptnavigation" className="hidden items-center gap-8 lg:flex">
          {nav.map((item) =>
            item.href === ORDER_PATH ? (
              <a key={item.label} href={item.href} className="font-semibold transition-colors duration-200 hover:text-primary">
                {item.label}
              </a>
            ) : (
              <Link key={item.label} href={item.href} className="font-semibold transition-colors duration-200 hover:text-primary">
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 lg:flex">
            <SocialLinks socials={project?.socials} slot="menu-social-links" />
            <LanguageSwitch />
          </div>
          {reserve ? (
            <ButtonLink href={RESERVATIONS_PATH} variant="outline" size="sm" className="hidden md:inline-flex">
              Tisch reservieren
            </ButtonLink>
          ) : null}
          {shop ? (
            <ButtonLink href={ORDER_PATH} size="sm" className="max-md:hidden">
              Jetzt bestellen
            </ButtonLink>
          ) : null}
          <MobileMenu
            items={nav.map((item) => ({ label: item.label, href: item.href }))}
            reserveHref={reserve ? RESERVATIONS_PATH : null}
          >
            <SocialLinks socials={project?.socials} slot="menu-social-links" />
            <LanguageSwitch />
          </MobileMenu>
        </div>
      </div>
    </header>
  )
}
