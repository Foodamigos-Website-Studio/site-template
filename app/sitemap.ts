import type { MetadataRoute } from "next"

import { SITE_LANGUAGE } from "@/lib/config"
import { giftCardsOn, reservationsOn } from "@/lib/modules"
import { getSiteUrl } from "@/lib/seo"
import { sitemapPaths } from "@/lib/site-pages"
import { getCompanies, getMenu, getPageMeta, getProject, getTagPages } from "@/lib/studio-api"
import { tagPath } from "@/lib/tag-pages"

/**
 * Rendered on every request, never the version prerendered at build (TP.QF0.7 DW8): a build often runs before Max wrote
 * the dish pages, or without the site API, and that version listed no /tags page. The live dish pages are read fresh
 * (past the 300 s cache and what the build cached), so the first fetch after a build lists every live page and a
 * drafted page leaves at once. The home FAQ reads the live list fresh too, so its link to a drafted page goes at the
 * same time; the dish page itself reads the cached list and falls back to the fresh one only for a slug the cached list
 * lacks.
 */
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [origin, project, menu, companies, entries, tagPages] = await Promise.all([getSiteUrl(), getProject(), getMenu(), getCompanies(), getPageMeta(), getTagPages(SITE_LANGUAGE, { fresh: true })])
  const paths = sitemapPaths(SITE_LANGUAGE, {
    menu: Boolean(menu?.companies.some((company) => company.menus.some((group) => group.categories.length > 0))),
    locations: Boolean(companies?.length),
    reservations: reservationsOn(project),
    giftCards: giftCardsOn(project),
  }, entries, tagPages)
  // A dish page's lastmod is when Max last wrote it (updatedAt from GET /tag-pages, DW6), never the request time.
  const dishUpdated = new Map((tagPages ?? []).map((page) => [tagPath(page.slug), page.updatedAt]))
  return paths.map((path) => {
    if (!dishUpdated.has(path)) return { url: `${origin}${path}`, lastModified: new Date() }
    const updatedAt = dishUpdated.get(path)
    const lastModified = updatedAt ? new Date(updatedAt) : null
    return lastModified && !Number.isNaN(lastModified.getTime()) ? { url: `${origin}${path}`, lastModified } : { url: `${origin}${path}` }
  })
}
