import { SITE_LANGUAGE } from "./config"
import { localizedPath } from "./localized-routes"
import { reservationsOn } from "./modules"
import type { Project } from "./studio-api"

export const ABOUT_PATH = "/ueber-uns"
export const ORDER_PATH = "/menu"
export const LOCATIONS_PATH = localizedPath("location-and-hours", SITE_LANGUAGE)
export const RESERVATIONS_PATH = localizedPath("reservations", SITE_LANGUAGE)

export function reservationsAvailable(project: Project | null): boolean {
  return reservationsOn(project) && Boolean(project?.reservation_url)
}

export const MAIN_NAV = [
  { label: "Menü", href: ORDER_PATH },
  { label: "Standorte", href: LOCATIONS_PATH },
  { label: "Über uns", href: ABOUT_PATH },
] as const
