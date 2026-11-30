// The home page's FAQ (F-TP): the four standard questions Max writes (GET /faq), "What are you known for?" linking every
// live dish page, merged with the questions the home already has (extraItems: pass your own FAQ here instead of a
// second FAQ block, so there is one FAQPage). Give each of your own items that answers a standard question its `key`:
// "known_for", "meals", "service" (delivery or takeout) or "areas"; then that standard question isn't added twice and
// the dish links go under your known-for question. Without `key`, only the same question (or the same in fewer words,
// "Do you offer delivery?") stands in for a standard one; any other own question, a longer one that adds a detail
// ("Do you offer delivery or takeout on Christmas Day?", TP.QF0.12) included, shows next to all four (TP.QF0.11).
// Through FaqBlock, so the markup and the JSON-LD match the coupons page.
// A dish page that left live (GET /tag-pages) loses its link here at once, no later than it 404s and leaves the sitemap.
// The template adds no FAQ text: with /faq failed or empty (and no extraItems) the section is left out, heading and all.
// Unstyled on purpose: style it like the site.
import type { ReactNode } from "react"

import { FaqBlock } from "@/components/seo/faq-block"
import { SITE_LANGUAGE } from "@/lib/config"
import { type ExtraFaqItem, liveDishLinks, mergeFaq } from "@/lib/site-faq"
import { getFaq, getTagPages } from "@/lib/studio-api"
import { tagPageLabels } from "@/lib/tag-pages"

export async function SiteFaq({ extraItems = [], heading }: { extraItems?: readonly ExtraFaqItem[]; heading?: ReactNode }) {
  // The live list read fresh: a drafted page loses its link at once, never after its own 404 (the dish page re-reads
  // the fresh list before it 404s a slug the cached list lacks, so a page the home links always opens).
  const [faq, pages] = await Promise.all([getFaq(), getTagPages(SITE_LANGUAGE, { fresh: true })])
  const items = mergeFaq(liveDishLinks(faq?.items ?? [], pages), extraItems)
  if (items.length === 0) return null
  return (
    <div data-slot="site-faq">
      <FaqBlock items={items} heading={heading ?? tagPageLabels(SITE_LANGUAGE).faq} />
    </div>
  )
}
