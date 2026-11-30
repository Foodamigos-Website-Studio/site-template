// The home page's FAQ (F-TP): the four standard questions Max writes (GET /faq), "What are you known for?" linking every
// live dish page, merged with the questions the home already has (extraItems: pass your own FAQ here instead of a
// second FAQ block, so there is one FAQPage). Give each of your own items that answers a standard question its `key`:
// "known_for", "meals", "service" (delivery or takeout) or "areas"; then that standard question isn't added twice and
// the dish links go under your known-for question. Through FaqBlock, so the markup and the JSON-LD match the coupons page.
// A dish page that left live (GET /tag-pages) loses its link here at once, no later than it 404s and leaves the sitemap.
// The template adds no FAQ text: with /faq failed or empty (and no extraItems) the section is left out, heading and all.
// Unstyled on purpose: style it like the site.
import type { ReactNode } from "react"

import { FaqBlock } from "@/components/seo/faq-block"
import { SITE_LANGUAGE } from "@/lib/config"
import { type ExtraFaqItem, liveDishLinks, mergeFaq } from "@/lib/site-faq"
import { getFaq, getProject, getTagPages } from "@/lib/studio-api"
import { tagPageLabels } from "@/lib/tag-pages"

export async function SiteFaq({ extraItems = [], heading }: { extraItems?: readonly ExtraFaqItem[]; heading?: ReactNode }) {
  // The live list read fresh: a drafted page loses its link at once, never after its own 404 (the dish page re-reads
  // the fresh list before it 404s a slug the cached list lacks, so a page the home links always opens).
  // The project (cached, the layout reads it too) gives the restaurant's name, so "Does <name> deliver?" is the delivery
  // or takeout question (TP.QF0.9).
  const [faq, pages, project] = await Promise.all([getFaq(), getTagPages(SITE_LANGUAGE, { fresh: true }), getProject()])
  const items = mergeFaq(liveDishLinks(faq?.items ?? [], pages), extraItems, { restaurant: project?.name })
  if (items.length === 0) return null
  return (
    <div data-slot="site-faq">
      <FaqBlock items={items} heading={heading ?? tagPageLabels(SITE_LANGUAGE).faq} />
    </div>
  )
}
