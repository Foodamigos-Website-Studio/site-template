// The home FAQ (F-TP): the four standard questions Max writes (GET /faq: known for, meals, delivery or takeout, areas),
// merged with the questions the site's home already has (extraItems, e.g. v0's own FAQ). The template adds no FAQ text:
// questions and answers come from /faq in the site's language, or from the site's own items.
//
// The site's own items should carry `key` when they answer a standard question: "known_for" (what the restaurant is known
// for, recommends or is popular for: the dish links go under it), "meals" (what food it serves), "service" (whether it
// delivers or offers takeout) or "areas" (where it delivers). With `key`, that standard question is never added a second
// time, whatever the wording. Without `key`, only a near-exact match stands in for a standard question (the same question,
// or the same question in fewer words: "Do you offer delivery?", E5; never a longer one that adds a detail, TP.QF0.12).
// Any other own question stays next to all four standard questions, so none is ever dropped or replaced by another topic
// (Nico's decision, TP.QF0.11, 30 Nov).
import type { FaqItem, FaqLink } from "./faq"
import type { SiteFaqItem, SiteFaqKey, TagPageSummary } from "./studio-api"
import { TAG_PAGES_PREFIX, tagPath } from "./tag-pages"

/**
 * A question the site's home already has. `key` says which standard question it answers, if any: "known_for", "meals",
 * "service" or "areas" (see above). Pass it whenever the question answers one of the four.
 */
export type ExtraFaqItem = FaqItem & { key?: SiteFaqKey }

/** A question's words without case or punctuation: "Do you offer delivery?" → do, you, offer, delivery. */
function words(text: string): string[] {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase()
    .split(/[\p{P}\p{S}\s]+/u)
    .filter((word) => word !== "")
}

/** Questions compared without case, spacing or punctuation: "Do you offer delivery?" = "do you offer delivery". */
function sameQuestion(a: string, b: string): boolean {
  const left = words(a).join("")
  return left !== "" && left === words(b).join("")
}

/**
 * The site's own question asks a standard one in fewer words when every word of the own question is in the standard
 * one: "Do you offer delivery?" asks "Do you offer delivery or takeout?" (TP.QF0.2), "Liefert ihr?" asks "Liefert ihr
 * oder kann ich abholen?". The own question needs at least two words, so "Delivery?" alone stays its own question.
 * Only this direction: an own question that adds a detail to a standard one ("Do you offer delivery or takeout on
 * Christmas Day?", "What areas do you serve after 10 pm?") asks something else, so the standard question stays
 * (TP.QF0.12).
 */
function asksSame(own: string, standard: string): boolean {
  if (sameQuestion(own, standard)) return true
  const [ownWords, standardWords] = [new Set(words(own)), new Set(words(standard))]
  return ownWords.size >= 2 && ownWords.size <= standardWords.size && [...ownWords].every((word) => standardWords.has(word))
}

/**
 * Only the site's own paths (/tags/...): never another host or a javascript: link. A strict allow-list, because browsers
 * read "/\evil.test" like "//evil.test" (another host); the backend builds these paths from slugs.
 */
const SITE_PATH = /^\/[A-Za-z0-9\-_/]*$/

export function sitePath(link: FaqLink): boolean {
  return SITE_PATH.test(link.path) && !link.path.startsWith("//") && link.label.trim() !== ""
}

/**
 * The /faq links to dish pages that are still live (DW4): a page that became a draft or lost its keyword leaves GET
 * /tag-pages, and with it its 404 (tagPageListed) and the sitemap. The home drops its link from the same list, so it
 * never links a page that 404s while /faq is still cached. With the list failed (null), the links stay as /faq has them.
 */
export function liveDishLinks(items: readonly SiteFaqItem[], pages: readonly TagPageSummary[] | null): SiteFaqItem[] {
  if (pages === null) return [...items]
  const live = new Set(pages.map((page) => tagPath(page.slug)))
  const dish = (path: string) => path.startsWith(`${TAG_PAGES_PREFIX}/`)
  return items.map((item) => ({ ...item, links: item.links.filter((link) => !dish(link.path) || live.has(link.path)) }))
}

function appendLinks(existing: readonly FaqLink[] | undefined, added: readonly FaqLink[]): FaqLink[] {
  const links = [...(existing ?? [])]
  for (const link of added) {
    if (!links.some((other) => other.path === link.path)) links.push(link)
  }
  return links
}

/**
 * The home FAQ: the site's own questions first, then each standard question from /faq the site doesn't have yet (same
 * key, the same question, or the same question in fewer words: asksSame). Each of the site's questions stands in for one
 * standard question at most, decided by the question alone: its key, else the one it asks word for word, else the first
 * in /faq's order it asks in fewer words. When that slot is taken, it stays as a repeat and never takes another topic's
 * slot, whatever the order or number of the site's questions (TP.QF0.13). A question without key that only shares the topic
 * ("Do you deliver?", "What's the dish of the day?") never takes a standard question's slot: both stay (TP.QF0.11). When
 * the site already answers "What are you known for?", the links to the live dish pages are appended to its answer
 * instead, so no question shows twice.
 */
export function mergeFaq(
  standard: readonly SiteFaqItem[],
  extraItems: readonly ExtraFaqItem[] = [],
): FaqItem[] {
  const items: FaqItem[] = extraItems.map(({ question, answer, links }) => ({ question, answer, ...(links ? { links } : {}) }))
  // Each own question without key stands in for one standard question only: the one it asks the same (word for word
  // first, else the first in /faq's order it asks in fewer words). It never claims another: a second own question of a
  // topic whose slot is taken stays next to all four (a repeat), it never falls through to another topic (TP.QF0.13).
  const target = extraItems.map((extra) => {
    if (extra.key !== undefined) return undefined
    const exact = standard.find((item) => sameQuestion(extra.question, item.question))
    return (exact ?? standard.find((item) => asksSame(extra.question, item.question)))?.key
  })
  const claimed = new Set<number>()
  const answering = (item: SiteFaqItem) => {
    let index = extraItems.findIndex((extra) => extra.key === item.key)
    if (index === -1) index = extraItems.findIndex((_, own) => !claimed.has(own) && target[own] === item.key)
    if (index !== -1) claimed.add(index)
    return index
  }

  for (const item of standard) {
    const links = item.links.filter(sitePath)
    const existing = answering(item)
    if (existing === -1) {
      if (items.some((other) => sameQuestion(other.question, item.question))) continue
      items.push({ question: item.question, answer: item.answer, ...(links.length > 0 ? { links } : {}) })
    } else if (links.length > 0) {
      items[existing] = { ...items[existing], links: appendLinks(items[existing].links, links) }
    }
  }
  return items
}
