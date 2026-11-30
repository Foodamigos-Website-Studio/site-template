// The home FAQ (F-TP): the four standard questions Max writes (GET /faq: known for, meals, delivery or takeout, areas),
// merged with the questions the site's home already has (extraItems, e.g. v0's own FAQ). The template adds no FAQ text:
// questions and answers come from /faq in the site's language, or from the site's own items.
//
// The site's own items should carry `key` when they answer a standard question: "known_for" (what the restaurant is known
// for, recommends or is popular for: the dish links go under it), "meals" (what food it serves), "service" (whether it
// delivers or offers takeout) or "areas" (where it delivers). With `key`, that standard question is never added a second
// time, whatever the wording. Without `key`, the word rules below decide, and they keep a question that asks a detail (a
// place, a day, a time, a fee: "Do you deliver to Bonn?") as the site's own, so the standard question stays (AC5).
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
 * The site's own question asks a standard one in other words when every word of the shorter question is in the longer
 * one: "Do you offer delivery?" asks "Do you offer delivery or takeout?" (TP.QF0.2), "Liefert ihr?" asks "Liefert ihr
 * oder kann ich abholen?". The shorter one needs at least two words, so "Delivery?" alone stays its own question.
 */
function asksSame(own: string, standard: string): boolean {
  if (sameQuestion(own, standard)) return true
  const [shorter, longer] = [new Set(words(own)), new Set(words(standard))].sort((a, b) => a.size - b.size)
  return shorter.size >= 2 && [...shorter].every((word) => longer.has(word))
}

/** Word beginnings in English and German (the site languages). A word matches when it starts with one of them. */
const DELIVERS = ["deliver", "liefer", "beliefer", "zustell"]
const PICKUP = ["takeout", "takeaway", "pickup", "carryout", "collect", "abhol", "mitnehm"]
const PICKUP_PHRASES = [["pick", "up"], ["take", "out"], ["take", "away"], ["to", "go"]]
/**
 * Words that share a beginning with a delivery or pickup word but ask something else (TP.QF0.3 review): suppliers
 * ("Lieferanten"), collecting loyalty points or stamps, a collection. A question with one of them is never the delivery
 * or areas question.
 */
const NOT_DELIVERY = ["lieferant", "collection", "collector", "point", "punkt", "loyal", "reward", "stamp", "stempel", "bonus", "treue", "prämie"]
const AREA = [
  "area", "zone", "postcode", "zip", "district", "neighbo", "gegend", "gebiet", "stadtteil", "bezirk", "umkreis", "postleitzahl", "plz",
  // TP.QF0.5: "What locations do you deliver to?", "What's your delivery radius?", "In welche Orte liefert ihr?".
  "location", "radius", "ort",
  // TP.QF0.10: "In welchem Bereich liefert ihr?".
  "bereich",
]
/**
 * Towns asked with what or which are the areas question (TP.QF0.8 run 5): "Which cities do you deliver to?", "In welche
 * Städte liefert ihr?". Whole words, and only with what or which (TP.QF0.7 review): "Do you deliver to Oklahoma City?",
 * "Do you deliver to the city centre?", "Liefert ihr in die Stadtmitte?" and "Liefert ihr in unser Dorf?" ask about one
 * place, a detail (TP.QF0.6), so the standard areas question stays on the home (AC5).
 */
const TOWNS = new Set([
  "city", "cities", "town", "towns", "village", "villages",
  "stadt", "städte", "städten", "dorf", "dörfer", "dörfern", "ortschaft", "ortschaften",
])
/** Suburbs are towns too (TP.QF0.10): "Which suburbs do you deliver to?", not "Do you deliver to the suburbs of Bonn?". */
const SUBURBS = ["suburb", "vorort"]
/** German compounds that end in an area word: "Liefergebiet", "Lieferzone", "Lieferradius" (TP.QF0.4), "Lieferort". */
const AREA_ENDS = ["gebiet", "zone", "radius", "umkreis", "gegend", "ort", "orte", "bereich", "reichweite"]
/**
 * How far the delivery reaches (TP.QF0.10): "What's your delivery range?". Only with a delivery word, so "What's your price
 * range?" stays its own question.
 */
const REACH = ["range"]
/** Whole words asking how far: "How far do you deliver?", "Wie weit liefert ihr?" (TP.QF0.5). With a delivery word only. */
const FAR = new Set(["far", "weit"])
/** Verbs that make an area word the areas question without a delivery word: "Which areas do you serve / cover?". */
const AREA_VERBS = ["serve", "serving", "cover", "reach", "bedien", "versorg", "abdeck"]
/** Whole words: "wo" as a word beginning would also match "Woche". */
const WHERE = new Set(["where", "wo", "wohin", ...FAR])
/**
 * One place outside the area ("Do you deliver outside the city?", "Liefert ihr außerhalb der Stadt?") is a delivery
 * detail (TP.QF0.6), not the areas question, also now that "city" and "Stadt" are area words (TP.QF0.8).
 */
const OUTSIDE = ["outside", "beyond", "außerhalb"]

/**
 * The known-for question (TP.QF0.4): "famous", "specialty" or "Spezialität" on their own, "known" or "bekannt" only with
 * "for"/"für"/"wofür" ("What is your restaurant known for?"), so "Is the allergen list known?" stays its own question.
 * "Daily specials" isn't a specialty: the beginnings need "specialt"/"speciali".
 */
const FAMOUS = ["famous", "specialt", "speciali", "signature", "berühmt", "spezialit"]
const KNOWN = ["known", "bekannt"]
const FOR = new Set(["for", "für", "wofür"])
/**
 * A superlative of known or good with a food word is the known-for question too (TP.QF0.5): "Was ist euer bekanntestes
 * Gericht?", "What's the best thing on the menu?". Whole words for best ("beste" as a beginning would match "bestellen"),
 * and not "bestseller" or "most popular" (borderline, they stay the site's own question).
 */
const KNOWN_MOST = ["bekanntest"]
/**
 * TP.QF0.8: asking what to order is the known-for question too, with what or which and no narrower detail: "What do you
 * recommend?", "Was empfehlt ihr?", "What should I try?", "Was sollte ich unbedingt probieren?", "What are your best
 * sellers?", "What's your most popular dish?", "Was ist euer beliebtestes Gericht?". Whole words for "try".
 */
const RECOMMEND = ["recommend", "empfehl", "probier", "popular", "bestsell", "beliebtest"]
const TRY = new Set(["try"])
/** "What makes you special?", "Was macht euch besonders?": whole words, so "today's specials" stays its own question. */
const SPECIAL = new Set(["special", "besonders"])
const MAKES = ["make", "mach"]
/** A drink recommendation ("Which wine do you recommend?") is narrower than what the restaurant is known for. */
const DRINK = ["wine", "wein", "drink", "getränk", "beer", "bier", "cocktail", "coffee", "kaffee", "tea", "tee"]
/**
 * TP.QF0.10: more ways to ask what the restaurant is known for, with what or which: its favourite or classic ("What's your
 * favourite dish?", "Was ist euer Lieblingsgericht?", "Was ist euer Klassiker?"), what sets it apart ("What sets you
 * apart?"), what guests love or order most ("What do guests love most?", "Was bestellen eure Gäste am liebsten?") and
 * what to order ("What should I order?", "Was sollte ich bestellen?"). These may name ordering; a way to order or pay
 * ("What's your favourite way to order?") still isn't the known-for question.
 */
const FAVOURITE = ["favourite", "favorite", "liebling", "klassiker", "classic"]
const FAVOURITE_WORDS = new Set(["apart", "unique", "einzigartig", "liebsten"])
const LOVE = new Set(["love", "loves"])
const MOST = new Set(["most"])
const SHOULD = new Set(["should", "sollte", "sollten", "soll"])
const ORDERING = ["order", "bestell"]
const NOT_DISH_WAY = ["way", "weg", "pay", "zahl"]
const BEST = new Set(["best", "beste", "bestes", "besten", "bester"])
/** "What's the best way to order food?", "Wie bestelle ich am besten Essen?" ask how to order or pay, not what's best. */
const NOT_BEST_DISH = ["order", "bestell", "way", "weg", "pay", "zahl"]
/** The meals question (TP.QF0.4): a food word asked with what or which ("What's on the menu?", "Was gibt es zu essen?"). */
const FOOD = ["food", "meal", "dish", "menu", "cuisine", "essen", "gericht", "speise", "küche", "mahlzeit"]
/** Verbs that ask for the food without a food word (TP.QF0.5): "What can I eat at your restaurant?", "Was serviert ihr?". */
const EAT = ["eat", "servier"]
const WHAT = new Set(["what", "which", "was", "welche", "welches", "welcher", "welchen", "welchem"])
/** A narrower food question (a diet, an allergen, a price, a time) stays its own question. */
const NARROW_FOOD = [
  "vegan", "vegetar", "gluten", "allerg", "halal", "kosher", "koscher", "lactose", "laktose", "dairy", "nut", "nuss",
  "spicy", "scharf", "kid", "child", "kinder", "price", "cost", "preis", "kost", "time", "when", "wann", "uhr",
  // A meal of the day is narrower too (TP.QF0.5 borderline): "Was serviert ihr zum Frühstück?" stays its own question.
  "breakfast", "brunch", "lunch", "dinner", "frühstück", "mittag", "abend",
]
/** A popular or recommended dish is never the meals question: it asks the known-for one (TP.QF0.8) or stays its own. */
const FOOD_DETAIL = [...NARROW_FOOD, "popular", "bestsell", "beliebt", "recommend", "empfehl"]
/** The meals question by its verb (TP.QF0.8): "What do you cook?", "Was kocht ihr?". */
const COOK = ["cook", "koch"]
/**
 * A delivery or order detail (a fee, a minimum order) asked about food is not the meals question either (TP.QF0.4
 * review): "What is the minimum order for food?", "Wie hoch ist der Mindestbestellwert für Essen?".
 */
const ORDER_DETAIL = ["fee", "charge", "minimum", "mindest", "gebühr"]
/** A delivery detail (cost, time, minimum order) is another question than whether the restaurant delivers. */
const DETAIL = ["how", "what", "when", "which", "why", "fee", "cost", "price", "charge", "minimum", "long", "wie", "was", "wann", "welche", "warum", "wieviel", "kost", "gebühr", "preis", "mindest", "dauer", "lange"]
/**
 * More delivery details (TP.QF0.6): whether it's free ("Is delivery free?", "Liefert ihr frei Haus?"), a day or time
 * ("Do you deliver on Sundays?", "Liefert ihr auch sonntags?", "late at night") or one place ("Do you deliver outside the
 * city?", "Liefert ihr nach Bonn?"). Such a question stays the site's own: it takes neither the delivery or takeout slot
 * nor the areas one, so both standard questions stay on the home (AC5).
 */
const DETAIL_MORE = [
  "free", "frei", "gratis", "umsonst",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "weekend", "holiday", "today", "tonight",
  "tomorrow", "late", "night", "montag", "dienstag", "mittwoch", "donnerstag", "samstag", "sonnabend", "sonntag",
  "wochenend", "feiertag", "werktag", "heute", "morgen", "spät", "nacht",
  ...OUTSIDE,
]
/**
 * More days and times (TP.QF0.9 corpus): "Do you deliver in the evening / before noon / until midnight / for lunch?",
 * "Do you deliver on Christmas Day?", "Liefert ihr auch abends / mittags / morgens / nachts?", "an Heiligabend".
 */
const TIME = [
  "time", "morning", "evening", "noon", "midday", "midnight", "afternoon", "breakfast", "brunch", "lunch", "dinner", "hour",
  "christmas", "easter", "abend", "mittag", "früh", "weihnacht", "heiligabend", "silvester", "ostern", "uhr", "stunde",
]
/**
 * German compounds that end in a detail: "Liefergebühr", "Lieferzeiten", "Lieferkosten", "Abholzeit", "Mindestbestellwert".
 * Matched inside the word, as the compound puts the delivery word first.
 */
const DETAIL_INSIDE = ["gebühr", "zeit", "kosten", "preis", "dauer", "mindest"]
/** A place named without a preposition: "Do you deliver downtown?", "uptown". */
const PLACE_WORDS = ["downtown", "uptown", "midtown", "nearby", "innenstadt", "zentrum"]
/**
 * Prepositions that name a target, a day or a time (TP.QF0.9, Nico): "to Bonn", "to the airport", "into town", "at night",
 * "on Sundays", "after 9pm", "for lunch", "ins Büro", "in die Uni", "nach Kreuzberg", "zum Flughafen", "an Feiertagen",
 * "am Montag", "bis 22 Uhr". Not "bei euch": that only says who.
 */
const TARGET_PREPOSITIONS = new Set([
  "to", "into", "in", "at", "on", "before", "after", "until", "till", "near", "around", "for",
  "ins", "in", "nach", "zum", "zur", "an", "am", "im", "ab", "bis", "vor", "um", "für",
])
/** Words a preposition may skip before its noun: "to my office", "in die Uni", "for the evening". */
const DETERMINERS = new Set([
  "the", "a", "an", "my", "your", "our", "his", "her", "their", "this", "that",
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "mein", "meine", "meinen", "meinem",
  "unser", "unsere", "unseren", "unserem", "euer", "eure", "euren", "eurem",
])
/**
 * Nouns after a preposition that name no target: the service itself ("for pickup", "zum Mitnehmen", "to go"), home ("nach
 * Hause", "at home": TP.QF0.6 review), the order or food ("for my order") and people ("to me", "bei euch").
 */
const NOT_TARGET = new Set([
  "go", "home", "hause", "order", "orders", "bestellung", "food", "essen", "you", "me", "us", "euch", "uns", "mir", "dich", "sie",
])

/** "to Bonn", "ins Büro", "on Sundays": a target preposition followed by a noun that names a place, a day or a time. */
function namesTarget(all: readonly string[], name: ReadonlySet<string>): boolean {
  return all.some((word, i) => {
    if (!TARGET_PREPOSITIONS.has(word)) return false
    let next = i + 1
    while (next < all.length && DETERMINERS.has(all[next])) next++
    const noun = all[next]
    if (noun === undefined) return false
    if (NOT_TARGET.has(noun) || name.has(noun)) return false
    return !has(DELIVERS, [noun]) && !hasPickup(all.slice(next, next + 2))
  })
}

/**
 * A delivery or pickup question asks a detail when it names a target or a time (TP.QF0.9, Nico: structure over word
 * lists): a target preposition with a place ("to Bonn", "ins Büro", "nach Kreuzberg"; not "nach Hause"), a number ("to
 * 10115", "after 9pm", "bis 22 Uhr"), a day or time word ("sonntags", "in the evening"), a fee or cost word, or a
 * question word (how much, when). Any other word, unknown or not ("delivered", "get", "possible", "guys", "curbside",
 * "lassen", "bestellen", the restaurant's own name), leaves it the plain service question: TP.QF0.7's allow-list made
 * every unknown word a detail, so each new plain wording added a second delivery question (TP.QF0.9).
 */
function asksDetail(all: readonly string[], name: ReadonlySet<string>): boolean {
  return (
    has(DETAIL, all) ||
    has(DETAIL_MORE, all) ||
    has(TIME, all) ||
    has(PLACE_WORDS, all) ||
    all.some((word) => DETAIL_INSIDE.some((part) => word.includes(part))) ||
    all.some((word) => /\d/.test(word)) ||
    namesTarget(all, name)
  )
}

function has(list: readonly string[], all: readonly string[]): boolean {
  return all.some((word) => list.some((start) => word.startsWith(start)))
}

function hasPickup(all: readonly string[]): boolean {
  return has(PICKUP, all) || PICKUP_PHRASES.some(([a, b]) => all.some((word, i) => word === a && all[i + 1] === b))
}

function hasArea(all: readonly string[]): boolean {
  return has(AREA, all) || all.some((word) => has(DELIVERS, [word]) && AREA_ENDS.some((end) => word.endsWith(end)))
}

function asksTowns(all: readonly string[]): boolean {
  return (all.some((word) => TOWNS.has(word)) || has(SUBURBS, all)) && all.some((word) => WHAT.has(word))
}

function asksWhere(all: readonly string[]): boolean {
  return hasArea(all) || asksTowns(all) || has(REACH, all) || all.some((word) => WHERE.has(word))
}

function asksWhatToOrder(all: readonly string[]): boolean {
  const bestSeller = all.some((word, i) => word === "best" && /^sellers?$/.test(all[i + 1] ?? ""))
  const special = all.some((word) => SPECIAL.has(word)) && has(MAKES, all)
  const recommends = has(RECOMMEND, all) || all.some((word) => TRY.has(word)) || bestSeller || special
  const lovedMost = all.some((word) => LOVE.has(word)) && all.some((word) => MOST.has(word))
  const shouldOrder = all.some((word) => SHOULD.has(word)) && has(ORDERING, all)
  const favourite = has(FAVOURITE, all) || all.some((word) => FAVOURITE_WORDS.has(word)) || lovedMost || shouldOrder
  if (!(recommends || favourite) || !all.some((word) => WHAT.has(word))) return false
  if (has(DELIVERS, all) || hasPickup(all) || has(NARROW_FOOD, all) || has(DRINK, all) || has(NOT_DISH_WAY, all)) return false
  return favourite || !has(ORDERING, all)
}

function asksKnownFor(all: readonly string[]): boolean {
  if (has(FAMOUS, all) || (has(KNOWN, all) && all.some((word) => FOR.has(word)))) return true
  if (asksWhatToOrder(all)) return true
  const superlative = has(KNOWN_MOST, all) || all.some((word) => BEST.has(word))
  if (!superlative || has(DELIVERS, all) || hasPickup(all) || has(NOT_BEST_DISH, all)) return false
  return has(FOOD, all) && !has(FOOD_DETAIL, all)
}

/**
 * A delivery, pickup or areas question that happens to name food ("Which areas do you deliver food to?") is never the
 * meals question (TP.QF0.4 review): it would take the meals slot, so the meals question went missing and the areas one
 * was added twice.
 */
function asksMeals(all: readonly string[]): boolean {
  if (has(DELIVERS, all) || hasPickup(all) || hasArea(all) || has(ORDER_DETAIL, all)) return false
  // A known-for question names food too ("Was ist euer bekanntestes Gericht?"): it never takes the meals slot (TP.QF0.5),
  // whatever order /faq lists the standard questions in.
  if (asksKnownFor(all)) return false
  return (has(FOOD, all) || has(EAT, all) || has(COOK, all)) && all.some((word) => WHAT.has(word)) && !has(FOOD_DETAIL, all)
}

/**
 * The site's own question asks a standard one by its topic, in the usual wordings the word check misses (TP.QF0.3):
 * "Bietet ihr Lieferung an?", "Gibt es Lieferung?" and "Do you deliver?" ask the delivery or takeout question;
 * "Wohin liefert ihr?" and "Where do you deliver?" ask the areas question. A delivery detail ("How much does delivery
 * cost?", "Wie lange dauert die Lieferung?") stays its own question, and so does a one-word question. So do a question
 * about suppliers or loyalty points ("Arbeitet ihr mit regionalen Lieferanten?", "Do you collect loyalty points?") and
 * one about where to pick up ("Where can I pick up my order?"): only a delivery word makes a "where" the areas question.
 * TP.QF0.4: "Was ist euer Liefergebiet?", "Welche Gegenden beliefert ihr?" and "Which areas do you serve?" ask the areas
 * question; "What are you famous for?" and "Was ist eure Spezialität?" the known-for one; "What's on the menu?" and
 * "Welche Speisen bietet ihr an?" the meals one ("Which dishes are vegan?" stays its own question).
 * TP.QF0.5: "In welche Orte liefert ihr?", "How far do you deliver?" and "What's your delivery radius?" ask the areas
 * question; "Was serviert ihr?" and "What can I eat at your restaurant?" the meals one; "Was ist euer bekanntestes
 * Gericht?" and "What's the best thing on the menu?" the known-for one, never the meals one.
 * TP.QF0.8: "Which cities do you deliver to?" and "In welche Städte liefert ihr?" ask the areas question; "What do you
 * cook?" and "Was kocht ihr?" the meals one; "What do you recommend?", "What should I try?", "What are your best
 * sellers?", "Was ist euer beliebtestes Gericht?" and "What makes you special?" the known-for one.
 */
function asksTopic(own: string, key: SiteFaqKey, name: ReadonlySet<string>): boolean {
  const all = words(own)
  if (all.length < 2) return false
  if (key === "known_for") return asksKnownFor(all)
  if (key === "meals") return asksMeals(all)
  if (has(NOT_DELIVERY, all)) return false
  const delivers = has(DELIVERS, all)
  if (key === "areas" && has(OUTSIDE, all)) return false
  if (key === "areas") return (delivers && asksWhere(all)) || ((hasArea(all) || asksTowns(all)) && has(AREA_VERBS, all))
  return key === "service" && (delivers || hasPickup(all)) && !asksWhere(all) && !asksDetail(all, name)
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
 * key, the same question, the same question in fewer words (asksSame), or the same topic (asksTopic)). Each of the site's questions stands in
 * for one standard question at most, the first it matches (by key first). When the site already answers "What are you
 * known for?", the links to the live dish pages are appended to its answer instead, so no question shows twice.
 * `restaurant` is the restaurant's name (GET /project): its words don't make a delivery question a detail (TP.QF0.9).
 */
export function mergeFaq(
  standard: readonly SiteFaqItem[],
  extraItems: readonly ExtraFaqItem[] = [],
  { restaurant }: { restaurant?: string | null } = {},
): FaqItem[] {
  const name = new Set(words(restaurant ?? ""))
  const items: FaqItem[] = extraItems.map(({ question, answer, links }) => ({ question, answer, ...(links ? { links } : {}) }))
  const claimed = new Set<number>()
  const answering = (item: SiteFaqItem) => {
    const free = (match: (extra: ExtraFaqItem) => boolean) => extraItems.findIndex((extra, index) => !claimed.has(index) && match(extra))
    const byKey = extraItems.findIndex((extra) => extra.key === item.key)
    const own = (match: (question: string) => boolean) => free((extra) => extra.key === undefined && match(extra.question))
    let index = byKey
    if (index === -1) index = own((question) => asksSame(question, item.question))
    if (index === -1) index = own((question) => asksTopic(question, item.key, name))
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
