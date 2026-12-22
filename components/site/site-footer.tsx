import Image from "next/image"
import Link from "next/link"

import { LegalLinks } from "@/components/legal/legal-links"
import { SocialLinks } from "@/components/site/social-links"
import { onlineShopOn } from "@/lib/modules"
import { ABOUT_PATH, LOCATIONS_PATH, ORDER_PATH } from "@/lib/site-links"
import { getProject } from "@/lib/studio-api"

export async function SiteFooter() {
  const project = await getProject()
  const shop = onlineShopOn(project)
  const linkClass = "font-semibold transition-colors duration-200 hover:underline"
  return (
    <footer className="bg-foreground text-background">
      <div className="mx-auto max-w-7xl px-5 py-14 md:px-9 md:py-20">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <Link href="/" translate="no" className="flex items-center gap-3 font-display text-3xl font-extrabold">
              {project?.logo_url ? (
                <Image src={project.logo_url} alt="" width={56} height={56} unoptimized className="size-14 rounded-lg" />
              ) : null}
              <span>{project?.name ?? "Wen Cheng"}</span>
            </Link>
            <p className="mt-4 text-background/70">Handgezogene Biang-Biang-Nudeln aus der offenen Küche. Berlin, seit 2021.</p>
            <div className="mt-5 [&_a]:text-background">
              <SocialLinks socials={project?.socials} slot="footer-social-links" />
            </div>
          </div>
          <nav aria-label="Fußzeile" className="flex flex-wrap gap-x-8 gap-y-3 md:flex-col md:gap-y-3">
            {shop ? (
              <a href={ORDER_PATH} className={linkClass}>
                Menü
              </a>
            ) : null}
            <Link href={LOCATIONS_PATH} className={linkClass}>
              Standorte
            </Link>
            <Link href={ABOUT_PATH} className={linkClass}>
              Über uns
            </Link>
          </nav>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-background/20 pt-6 text-sm text-background/70 md:flex-row md:items-center md:justify-between">
          <span translate="no">
            © {new Date().getFullYear()} {project?.name}
          </span>
          <div data-slot="footer-legal">
            <LegalLinks />
          </div>
        </div>
      </div>
    </footer>
  )
}
