// The home FAQ (F-TP, TP.3). GET /faq is replayed from tests/fixtures/site-api/faq*.json, copied unchanged from the
// Website Studio v2 backend's tests/Fixtures/site-api/ (TP.1, feature/tp-dish-pages-home-faq-on at c5c3f80), where they
// were recorded from the real route on the local stack for website 42 (German): faq (one live dish page),
// faq-no-live-pages and faq-empty (no FAQ written yet).
import type { ReactElement } from "react"
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"

import faqEmptyFixture from "./fixtures/site-api/faq-empty.json"
import faqNoLivePagesFixture from "./fixtures/site-api/faq-no-live-pages.json"
import faqFixture from "./fixtures/site-api/faq.json"

import { SiteFaq } from "@/components/seo/site-faq"
import { faqPage } from "@/lib/faq"
import { type ExtraFaqItem, liveDishLinks, mergeFaq, sitePath } from "@/lib/site-faq"
import { getFaq, type SiteFaqItem, type SiteFaqKey } from "@/lib/studio-api"
import Home from "@/app/page"

const standard = faqFixture.data.items as SiteFaqItem[]

// TP.QF0.2 (found in TP.7): the English /faq's four questions (AC15), a v0 home that already asks a shorter delivery question.
const english: SiteFaqItem[] = [
  { ...standard[0], question: "What are you known for?" },
  { ...standard[1], question: "What meals do you serve?" },
  { ...standard[2], question: "Do you offer delivery or takeout?" },
  { ...standard[3], question: "What areas do you serve?" },
]

// TP.QF0.11, Nico's never-drop rule (30 Nov): without key, the home's own question stands in for a standard one only on
// a near-exact match (the same question, or the same in fewer words: E5 "Do you offer delivery?"). A question that only
// shares the topic stays next to all four standard questions, the dish links on the standard known-for one. With its key,
// it stands in for exactly that standard question (DW3), the dish links moving to it for known_for.
const siteOf = (language: "de" | "en") => (language === "de" ? standard : english)

/** Without key: the own question first, then all four standard questions, the dish links on the standard known-for one. */
function keepsAllFour(site: SiteFaqItem[], question: string) {
  const items = mergeFaq(site, [{ question, answer: "Own answer." }])
  expect(items.map((item) => item.question)).toEqual([question, ...site.map((item) => item.question)])
  expect(items[0]).toEqual({ question, answer: "Own answer." })
  const knownFor = site.findIndex((item) => item.key === "known_for")
  expect(items[knownFor + 1].links).toEqual(site[knownFor].links.filter(sitePath))
  return items
}

/** With its key: the own question stands in for exactly that standard question (the dish links move to it for known_for). */
function keyedTakes(site: SiteFaqItem[], question: string, key: SiteFaqKey) {
  const items = mergeFaq(site, [{ key, question, answer: "Own answer." }])
  expect(items.map((item) => item.question)).toEqual([question, ...site.filter((item) => item.key !== key).map((item) => item.question)])
  const dishLinks = site.find((item) => item.key === "known_for")!.links.filter(sitePath)
  const linked = items.filter((item) => item.links?.some((link) => link.path.startsWith("/tags/")))
  expect(linked.map((item) => item.links)).toEqual([dishLinks])
  if (key === "known_for") expect(items[0].links).toEqual(dishLinks)
  return items
}

/** The site API as recorded: /faq answered with `faq` (or a status), the project for the home page. */
function replaySiteApi(faq: { status: number; body: unknown } | "offline") {
  const calls: string[] = []
  vi.stubGlobal("fetch", async (input: string) => {
    const url = new URL(input)
    calls.push(`${url.pathname.replace(/^\/api\/projects\/[^/]+/, "")}${url.search}`)
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
    if (url.pathname.endsWith("/faq")) {
      if (faq === "offline") throw new TypeError("fetch failed")
      return json(faq.status, faq.body)
    }
    if (/\/api\/projects\/[^/]+$/.test(url.pathname)) return json(200, { data: { name: "Trattoria Bella", tagline: null } })
    return json(404, { message: "Not found." })
  })
  return calls
}

async function renderSiteFaq(props: Parameters<typeof SiteFaq>[0] = {}) {
  const element = await SiteFaq(props)
  return element ? renderToStaticMarkup(element) : ""
}

/** The whole page as the server renders it, async components (SiteFaq) included. */
async function renderPage(element: ReactElement) {
  const stream = await renderToReadableStream(element)
  await stream.allReady
  return new Response(stream).text()
}

function jsonLd(html: string) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  return match ? JSON.parse(match[1]) : null
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("site API contract (TP.1's recorded /faq)", () => {
  it("reads the four standard questions in the site's language, known_for linking the live dish pages", async () => {
    const calls = replaySiteApi({ status: 200, body: faqFixture })
    const faq = await getFaq("de")
    expect(calls).toEqual(["/faq?lang=de"])
    expect(faq?.items.map((item) => item.key)).toEqual(["known_for", "meals", "service", "areas"])
    expect(faq?.items[0].links).toEqual([{ label: "Poke Bowl", path: "/tags/poke-bowl" }])
    expect(faq?.items.slice(1).every((item) => item.links.length === 0)).toBe(true)
  })

  it("reads {items: []} before Max wrote the FAQ, and null when the site API fails", async () => {
    replaySiteApi({ status: 200, body: faqEmptyFixture })
    expect(await getFaq("de")).toEqual({ items: [] })
    replaySiteApi({ status: 500, body: { message: "Server Error" } })
    expect(await getFaq("de")).toBeNull()
  })
})

describe("home FAQ section", () => {
  it("shows the four German questions from /faq, the known-for answer linking every live dish page", async () => {
    replaySiteApi({ status: 200, body: faqFixture })
    const html = await renderSiteFaq()
    for (const item of standard) {
      expect(html).toContain(`<summary>${item.question}</summary>`)
      expect(html).toContain(item.answer)
    }
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html).toContain('<li><a href="/tags/poke-bowl">Poke Bowl</a></li>')
    expect(html).toContain("<h2>Häufige Fragen</h2>")
  })

  it("with no live dish pages: the known-for answer has no links and the other questions still show", async () => {
    replaySiteApi({ status: 200, body: faqNoLivePagesFixture })
    const html = await renderSiteFaq()
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html).not.toContain("<a ")
    expect(html).not.toContain('data-slot="faq-links"')
  })

  it.each([
    ["is empty (no FAQ written yet)", { status: 200, body: faqEmptyFixture }],
    ["answers 500", { status: 500, body: { message: "Server Error" } }],
    ["answers 404", { status: 404, body: { message: "Not found." } }],
    ["is offline", "offline"],
  ] as const)("is left out when /faq %s: no heading, no error text", async (_, faq) => {
    replaySiteApi(faq)
    expect(await SiteFaq({})).toBeNull()
  })

  it("leaves the home page standing without the section when /faq fails", async () => {
    replaySiteApi({ status: 500, body: { message: "Server Error" } })
    const html = await renderPage(await Home())
    expect(html).toContain('<h1 translate="no">Trattoria Bella</h1>')
    expect(html).not.toContain('data-slot="faq"')
    expect(html).not.toContain("<h2>")
    expect(html).not.toMatch(/error/i)
  })

  it("is on the home page with the recorded /faq", async () => {
    replaySiteApi({ status: 200, body: faqFixture })
    const html = await renderPage(await Home())
    expect(html).toContain('<h1 translate="no">Trattoria Bella</h1>')
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html).toContain('<a href="/tags/poke-bowl">Poke Bowl</a>')
  })
})

describe("merge with the home's own questions (extraItems)", () => {
  const delivery: ExtraFaqItem = { question: "Liefert ihr oder kann ich abholen?", answer: "Ja, wir liefern bis 22 Uhr." }

  it("adds no standard question the home already has (same question): no duplicate", () => {
    const items = mergeFaq(standard, [delivery])
    expect(items.map((item) => item.question)).toEqual([
      "Liefert ihr oder kann ich abholen?",
      "Wofür seid ihr bekannt?",
      "Welche Gerichte gibt es bei euch?",
      "In welche Gegenden liefert ihr?",
    ])
    expect(items[0].answer).toBe("Ja, wir liefern bis 22 Uhr.")
  })

  it("matches questions without case, spacing or punctuation, and by the standard key", () => {
    const items = mergeFaq(standard, [
      { question: "  liefert ihr ODER kann ich abholen ", answer: "Ja." },
      { key: "areas", question: "Wohin kommt ihr?", answer: "Nach Mitte und Wedding." },
    ])
    expect(items).toHaveLength(4)
    expect(items.map((item) => item.question)).not.toContain("In welche Gegenden liefert ihr?")
  })


  it("adds no 'Do you offer delivery or takeout?' when the home already asks 'Do you offer delivery?' (E5), known-for links appended", () => {
    const items = mergeFaq(english, [{ question: "Do you offer delivery?", answer: "Yes, until 10 pm." }])
    expect(items.map((item) => item.question)).toEqual([
      "Do you offer delivery?",
      "What are you known for?",
      "What meals do you serve?",
      "What areas do you serve?",
    ])
    expect(items[0].answer).toBe("Yes, until 10 pm.")
    expect(items[1].links).toEqual([{ label: "Poke Bowl", path: "/tags/poke-bowl" }])
  })

  it("matches a shorter own question whose words are all in a standard one, in German too, each to one standard question", () => {
    const items = mergeFaq(standard, [{ question: "Liefert ihr?", answer: "Ja." }])
    // "Liefert ihr?" is in the service question and the areas question: it answers the first, the areas one is still added.
    expect(items.map((item) => item.question)).toEqual([
      "Liefert ihr?",
      "Wofür seid ihr bekannt?",
      "Welche Gerichte gibt es bei euch?",
      "In welche Gegenden liefert ihr?",
    ])
    // TP.QF0.12: only the shorter (or equal) own question stands in. One that adds a detail asks something else, so the
    // standard question stays next to it.
    const takeout = mergeFaq(english, [{ question: "Do you offer delivery or takeout to my area?", answer: "Yes." }])
    expect(takeout.map((item) => item.question)).toContain("Do you offer delivery or takeout?")
    expect(takeout).toHaveLength(5)
  })

  // TP.QF0.3 (found in TP.7 run 2) took these by topic; TP.QF0.11 (Nico, 30 Nov): without key they stay next to the
  // standard delivery or takeout question (never another topic dropped), and with key "service" they stand in for it.
  it.each([
    ["de", "Bietet ihr Lieferung an?"],
    ["de", "Gibt es Lieferung?"],
    ["de", "Habt ihr einen Lieferservice?"],
    ["de", "Kann man bei euch abholen?"],
    ["en", "Do you deliver?"],
    ["en", "Is there delivery?"],
    ["en", "Can I pick up my order?"],
    ["en", "Do you do takeaway?"],
  ] as const)("keeps the %s home's %j without key next to all four standard questions, and with key 'service' in its slot", (language, question) => {
    keepsAllFour(siteOf(language), question)
    keyedTakes(siteOf(language), question, "service")
  })

  it.each([
    ["de", "Wohin liefert ihr?"],
    ["de", "Liefert ihr in meinen Stadtteil?"],
    ["en", "Where do you deliver?"],
    ["en", "Which areas do you deliver to?"],
  ] as const)("keeps the %s home's %j without key next to all four, and with key 'areas' in the areas slot (TP.QF0.11)", (language, question) => {
    keepsAllFour(siteOf(language), question)
    keyedTakes(siteOf(language), question, "areas")
  })

  it.each([
    "How much does delivery cost?",
    "Is there a minimum order for delivery?",
    "Wie lange dauert die Lieferung?",
    "Was kostet die Lieferung?",
  ])("keeps %j as its own question: it asks a delivery detail, the standard question is still added", (question) => {
    const site = /[äöüß]|Lieferung/.test(question) ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...site.map((item) => item.question)])
  })

  // TP.QF0.3 review: a supplier, loyalty-points or pickup-location question is not the delivery or areas question, so
  // all four standard questions stay on the home (AC5).
  it.each([
    "Arbeitet ihr mit regionalen Lieferanten?",
    "Wer sind eure Lieferanten?",
    "Kann ich bei euch Treuepunkte sammeln?",
    "Do you collect loyalty points?",
    "Can I collect points with my order?",
    "Do you have a loyalty card collection?",
    "Where can I pick up my order?",
    "Wo kann ich meine Bestellung abholen?",
  ])("keeps %j as its own question and all four standard questions (AC5)", (question) => {
    const site = /[äöüß]|ihr|euch|eure|ich/.test(question) ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...site.map((item) => item.question)])
  })

  // TP.QF0.4 (found in TP.7) took these wordings by topic. TP.QF0.11 (Nico, 30 Nov): without key, a topic match never
  // replaces a standard question, so each stays next to all four; with its key it takes exactly that slot (DW3).
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const isGerman = (question: string) => /[äöüß]|ihr|euch|eure|euer|der/.test(question)
  const without = (site: SiteFaqItem[], index: number) => questions(site).filter((_, i) => i !== index)

  it.each([
    "Which areas do you serve?",
    "What areas do you cover?",
    "Was ist euer Liefergebiet?",
    "Wie groß ist euer Liefergebiet?",
    "Welche Gegenden beliefert ihr?",
  ])("keeps the home's %j without key next to all four, and with key 'areas' in the areas slot", (question) => {
    const site = isGerman(question) ? standard : english
    keepsAllFour(site, question)
    expect(keyedTakes(site, question, "areas").map((item) => item.question)).toEqual([question, ...without(site, 3)])
  })

  it.each([
    "What are you famous for?",
    "What is your restaurant known for?",
    "What is your specialty?",
    "Wofür ist euer Restaurant bekannt?",
    "Was ist eure Spezialität?",
  ])("keeps the home's %j without key next to all four, and with key 'known_for' takes the dish links (AC8, E5)", (question) => {
    const site = isGerman(question) ? standard : english
    keepsAllFour(site, question)
    expect(keyedTakes(site, question, "known_for")[0]).toEqual({ question, answer: "Own answer.", links: [{ label: "Poke Bowl", path: "/tags/poke-bowl" }] })
  })

  it.each([
    "What food do you serve?",
    "What kind of food do you serve?",
    "What meals do you offer?",
    "What's on the menu?",
    "Was gibt es bei euch zu essen?",
    "Welche Gerichte bietet ihr an?",
    "Welche Speisen bietet ihr an?",
    "Was steht auf der Speisekarte?",
    "Welche Gerichte kann ich bestellen?",
  ])("keeps the home's %j without key next to all four, and with key 'meals' in the meals slot (AC8)", (question) => {
    const site = isGerman(question) ? standard : english
    keepsAllFour(site, question)
    expect(keyedTakes(site, question, "meals").map((item) => item.question)).toEqual([question, ...without(site, 1)])
  })

  // A narrower question about the same topic stays its own, and all four standard questions stay (AC5).
  it.each([
    "Which dishes are vegan?",
    "What does the food cost?",
    "Habt ihr glutenfreie Gerichte?",
    "Welche Gerichte sind vegetarisch?",
    "Was kostet das Essen?",
    "Is the allergen list known?",
    "Do you have daily specials?",
    "Aus welchem Anbaugebiet kommt euer Wein?",
    "Where do you serve breakfast?",
  ])("keeps %j as its own question and all four standard questions (AC5)", (question) => {
    const site = isGerman(question) ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  // TP.QF0.4 review: a delivery or areas question with a food word must never take the meals slot (AC5). TP.QF0.11: without
  // key it takes no slot at all.
  it.each([
    "Which areas do you deliver food to?",
    "Welche Gebiete beliefert ihr mit Speisen?",
  ])("keeps the home's %j without key next to all four, the meals question included (AC5)", (question) => {
    keepsAllFour(isGerman(question) ? standard : english, question)
  })

  // Every word of the standard areas question plus a detail: until TP.QF0.12 these stood in for it. They are longer than
  // the standard question, so without key they now stay next to all four (TP.QF0.12, never-drop rule).
  it.each([
    "What areas do you serve food in?",
    "In welche Gegenden liefert ihr Essen?",
  ])("keeps the home's %j (the areas question plus a detail) without key next to all four (AC5, AC8, TP.QF0.12)", (question) => {
    keepsAllFour(isGerman(question) ? standard : english, question)
  })

  it.each([
    "What is the minimum order for food delivery?",
    "What is the delivery fee for food?",
    "Which food can I take away?",
    "What is the minimum order for food?",
    "Wie hoch ist der Mindestbestellwert für Essen?",
    "Was kostet die Lieferung von Speisen?",
  ])("keeps the delivery detail %j as its own question and all four standard questions (AC5)", (question) => {
    const site = isGerman(question) ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  it("keeps a different question that merely shares words with a standard one", () => {
    const items = mergeFaq(english, [
      { question: "Do you offer catering?", answer: "Yes." },
      { question: "Delivery?", answer: "Yes." },
    ])
    expect(items.map((item) => item.question)).toEqual(["Do you offer catering?", "Delivery?", ...english.map((item) => item.question)])
  })

  it("appends the known-for links to the home's own known-for answer, each link once", () => {
    const own: ExtraFaqItem = { key: "known_for", question: "Was macht euch aus?", answer: "Unsere Bowls.", links: [{ label: "Poke Bowl", path: "/tags/poke-bowl" }, { label: "Speisekarte", path: "/speisekarte" }] }
    const items = mergeFaq(
      [{ ...standard[0], links: [...standard[0].links, { label: "Acai Bowl", path: "/tags/acai-bowl" }] }, ...standard.slice(1)],
      [own],
    )
    expect(items).toHaveLength(4)
    expect(items[0]).toEqual({
      question: "Was macht euch aus?",
      answer: "Unsere Bowls.",
      links: [{ label: "Poke Bowl", path: "/tags/poke-bowl" }, { label: "Speisekarte", path: "/speisekarte" }, { label: "Acai Bowl", path: "/tags/acai-bowl" }],
    })
    expect(items.map((item) => item.question)).not.toContain("Wofür seid ihr bekannt?")
  })

  it("keeps the home's other questions and adds every standard one it lacks after them", () => {
    const items = mergeFaq(standard, [{ question: "Habt ihr vegane Gerichte?", answer: "Ja." }])
    expect(items.map((item) => item.question)).toEqual(["Habt ihr vegane Gerichte?", ...standard.map((item) => item.question)])
    expect(items[1].links).toEqual([{ label: "Poke Bowl", path: "/tags/poke-bowl" }])
  })

  it("links only the site's own paths", () => {
    const items = mergeFaq([{ ...standard[0], links: [{ label: "x", path: "https://evil.test" }, { label: "y", path: "//evil.test" }, { label: "z", path: "javascript:alert(1)" }] }])
    expect(items[0].links).toBeUndefined()
  })

  it("renders one section with the home's questions when /faq is down", async () => {
    replaySiteApi({ status: 500, body: {} })
    const html = await renderSiteFaq({ extraItems: [delivery] })
    expect(html.match(/<details>/g)).toHaveLength(1)
    expect(html.match(/<script/g)).toHaveLength(1)
  })

  it("renders the merged FAQ as one FAQ block with one FAQPage", async () => {
    replaySiteApi({ status: 200, body: faqFixture })
    const html = await renderSiteFaq({ extraItems: [delivery] })
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html.match(/<script/g)).toHaveLength(1)
    expect(jsonLd(html).mainEntity).toHaveLength(4)
  })

  it("renders an English home that asks 'Do you offer delivery?' with four questions, one FAQPage and the known-for link (E5)", async () => {
    replaySiteApi({ status: 200, body: { data: { items: english } } })
    const html = await renderSiteFaq({ extraItems: [{ question: "Do you offer delivery?", answer: "Yes, until 10 pm." }] })
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html).not.toContain("Do you offer delivery or takeout?")
    expect(html).toContain('<li><a href="/tags/poke-bowl">Poke Bowl</a></li>')
    expect(jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)).toEqual([
      "Do you offer delivery?",
      "What are you known for?",
      "What meals do you serve?",
      "What areas do you serve?",
    ])
  })
})

// TP.QF0.5 (found in TP.7 run 4): "Was ist euer bekanntestes Gericht?" / "What's the best thing on the menu?" took the
// meals slot. TP.QF0.11 (Nico, 30 Nov): without key, these wordings take no slot at all; with their key, exactly theirs.
describe("merge with the home's own questions: TP.QF0.5 wordings", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const without = (site: SiteFaqItem[], index: number) => questions(site).filter((_, i) => i !== index)
  const keys = ["known_for", "meals", "service", "areas"] as const
  const dishLinks = [
    { label: "Poke Bowl", path: "/tags/poke-bowl" },
    { label: "Acai Bowl", path: "/tags/acai-bowl" },
    { label: "Hawaiian Curry", path: "/tags/hawaiian-curry" },
    { label: "Sweet Bowl", path: "/tags/sweet-bowl" },
  ]
  const siteFor = (language: "de" | "en") => (language === "de" ? standard : english)

  const cases = [
    ["areas", "de", "In welche Orte liefert ihr?"],
    ["areas", "de", "Wie weit liefert ihr?"],
    ["areas", "en", "What locations do you deliver to?"],
    ["areas", "en", "How far do you deliver?"],
    ["areas", "en", "What's your delivery radius?"],
    ["meals", "de", "Was serviert ihr?"],
    ["meals", "en", "What can I eat at your restaurant?"],
    ["known_for", "de", "Was ist euer bekanntestes Gericht?"],
    ["known_for", "en", "What's the best thing on the menu?"],
  ] as const

  it.each(cases)("keeps the home's %s question (%s) %j without key next to all four standard questions (AC5, TP.QF0.11)", (_key, language, question) => {
    keepsAllFour(siteFor(language), question)
  })

  it.each(cases)("takes the home's %s question (%s) %j with its key the same way", (key, language, question) => {
    const site = siteFor(language)
    const items = mergeFaq(site, [{ key, question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...without(site, keys.indexOf(key))])
  })

  it.each([
    ["de", "Was ist euer bekanntestes Gericht?"],
    ["en", "What's the best thing on the menu?"],
  ] as const)("never lets the known-for question %s %j take the meals slot, even when /faq lists meals first", (language, question) => {
    const site = siteFor(language)
    keepsAllFour([site[1], site[0], site[2], site[3]], question)
    const keyed = keyedTakes([site[1], site[0], site[2], site[3]], question, "known_for")
    expect(keyed.map((item) => item.question)).toEqual([question, site[1].question, site[2].question, site[3].question])
  })

  // Borderline wordings (not counted in the finding). What they do is pinned here so a later word list doesn't move them
  // silently: each stays the site's own question and all four standard questions are still added.
  // (The popular, bestseller and recommend wordings left this list in TP.QF0.8: they ask the known-for question now.)
  it.each([
    "What do you serve for lunch?",
    "Was gibt es zum Mittagessen?",
    "Was serviert ihr zum Frühstück?",
    "Do you have vegetarian dishes?",
    "Habt ihr vegetarische Gerichte?",
    "What's the best way to order?",
    "Kann ich bei euch bestellen?",
  ])("keeps the borderline %j as its own question and all four standard questions", (question) => {
    const site = /[äöüß]|ihr|euch|euer/.test(question) ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  // The new "best" and "Ort" words don't pull in other questions: an ordering question with "best" and a food word is not
  // the known-for one (the standard known-for question is still added), "sofort" is not an area ("Ort").
  it.each(["What's the best way to order food?", "Wie bestelle ich am besten Essen?", "What's the best way to pay for my food?"])(
    "never takes %j as the known-for question: the standard known-for question with its links is still added",
    (question) => {
      const site = /ich|Essen/.test(question) ? standard : english
      const items = mergeFaq(site, [{ question, answer: "Own answer." }])
      expect(items[0].question).toBe(question)
      expect(items.find((item) => item.question === site[0].question)?.links).toEqual([{ label: "Poke Bowl", path: "/tags/poke-bowl" }])
    },
  )

  it("never takes 'Liefert ihr sofort?' as the areas question; without key it keeps all four (TP.QF0.11)", () => {
    keepsAllFour(standard, "Liefert ihr sofort?")
  })

  it.each(["de", "en"] as const)("renders a whole %s home of these wordings: with their keys one question per topic, the four dish links on its known-for one", async (language) => {
    const site = siteFor(language).map((item) => (item.key === "known_for" ? { ...item, links: dishLinks } : item))
    const own: ExtraFaqItem[] =
      language === "de"
        ? [
            { key: "known_for", question: "Was ist euer bekanntestes Gericht?", answer: "Die Poke Bowl." },
            { key: "meals", question: "Was serviert ihr?", answer: "Bowls und Currys." },
            { key: "areas", question: "Wie weit liefert ihr?", answer: "Bis 5 km." },
          ]
        : [
            { key: "known_for", question: "What's the best thing on the menu?", answer: "The poke bowl." },
            { key: "meals", question: "What can I eat at your restaurant?", answer: "Bowls and curries." },
            { key: "areas", question: "How far do you deliver?", answer: "Up to 5 km." },
          ]
    // Without the keys, all three stay next to all four standard questions (7), the dish links on the standard one.
    const unkeyed = mergeFaq(site, own.map(({ question, answer }) => ({ question, answer })))
    expect(unkeyed.map((item) => item.question)).toEqual([...own.map((item) => item.question), ...questions(site)])
    expect(unkeyed[3].links).toEqual(dishLinks)
    const items = mergeFaq(site, own)
    expect(items.map((item) => item.question)).toEqual([...own.map((item) => item.question), site[2].question])
    expect(items[0].links).toEqual(dishLinks)
    expect(items.slice(1).every((item) => item.links === undefined)).toBe(true)

    replaySiteApi({ status: 200, body: { data: { items: site } } })
    const html = await renderSiteFaq({ extraItems: own })
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html.match(/<script/g)).toHaveLength(1)
    for (const link of dishLinks) expect(html.match(new RegExp(`href="${link.path}"`, "g"))).toHaveLength(1)
    const names = jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)
    expect(names).toEqual(items.map((item) => item.question))
    expect(new Set(names).size).toBe(4)
  })
})

describe("home FAQ JSON-LD", () => {
  it("is a valid FAQPage of the four questions, the known-for answer naming its dish pages", async () => {
    replaySiteApi({ status: 200, body: faqFixture })
    const ld = jsonLd(await renderSiteFaq())
    expect(ld["@context"]).toBe("https://schema.org")
    expect(ld["@type"]).toBe("FAQPage")
    expect(ld.mainEntity).toHaveLength(4)
    for (const entity of ld.mainEntity) {
      expect(entity["@type"]).toBe("Question")
      expect(entity.acceptedAnswer["@type"]).toBe("Answer")
      expect(entity.acceptedAnswer.text.length).toBeGreaterThan(0)
    }
    expect(ld.mainEntity[0]).toEqual({
      "@type": "Question",
      name: "Wofür seid ihr bekannt?",
      // TP.QF0.7 DW5: the answer names "Poke Bowls" already, so the link label isn't appended again.
      acceptedAnswer: { "@type": "Answer", text: "Für frische Poke Bowls, Hawaiian Currys und Acai Bowls in Berlin Mitte." },
    })
    expect(ld).toEqual(faqPage(mergeFaq(standard)))
  })

  it("escapes an answer or a dish name containing <script>", async () => {
    const body = { data: { items: [{ ...standard[0], answer: "</script><script>alert(1)</script>", links: [{ label: "<script>x</script>", path: "/tags/x" }] }] } }
    replaySiteApi({ status: 200, body })
    const html = await renderSiteFaq()
    const script = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]
    expect(script).not.toContain("<")
    expect(html.match(/<script/g)).toHaveLength(1)
    expect(jsonLd(html).mainEntity[0].acceptedAnswer.text).toBe("</script><script>alert(1)</script> <script>x</script>")
  })
})

// Sterling's review of TP.3: a backslash after the first slash ("/\evil.test") is read by browsers like
// "//evil.test", another host. Only the site's own slug paths become links.
describe("known-for links stay on the site", () => {
  it.each(["/\\evil.test", "//evil.test", "/tags/x?y=1", "javascript:alert(1)", "https://evil.test/tags/x", "/tags/ä"])(
    "refuses %s",
    (path) => {
      expect(sitePath({ label: "Pizza", path })).toBe(false)
    },
  )

  it.each(["/tags/pizza-margherita", "/tags/lasagne_al_forno", "/"])("keeps %s", (path) => {
    expect(sitePath({ label: "Pizza", path })).toBe(true)
  })
})

// TP.QF0.6 (found in TP.7): a delivery detail (a fee, a day, a time, one place) took the delivery or takeout slot, so the
// standard "Do you offer delivery or takeout?" / "Liefert ihr oder kann ich abholen?" went missing (AC5). Each detail
// stays the site's own question and all four standard questions are added. A question about one place ("outside the
// city", "nach Bonn") is a detail too: it takes neither the delivery nor the areas slot.
describe("merge with the home's own questions: delivery details (TP.QF0.6)", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const details = [
    ["en", "Is delivery free?"],
    ["en", "Is there free delivery?"],
    ["en", "Do you deliver on Sundays?"],
    ["en", "Do you deliver on weekends?"],
    ["en", "Do you deliver on public holidays?"],
    ["en", "Do you deliver late at night?"],
    ["en", "Can I pick up my order on Sunday?"],
    ["en", "Do you deliver outside the city?"],
    ["de", "Liefert ihr auch sonntags?"],
    ["de", "Liefert ihr am Wochenende?"],
    ["de", "Liefert ihr auch an Feiertagen?"],
    ["de", "Liefert ihr frei Haus?"],
    ["de", "Ist die Lieferung gratis?"],
    ["de", "Kann man auch sonntags abholen?"],
    ["de", "Liefert ihr nach Bonn?"],
    ["de", "Liefert ihr außerhalb der Stadt?"],
    // Already their own question before TP.QF0.6; pinned so they stay.
    ["en", "How much does delivery cost?"],
    ["de", "Ist die Lieferung kostenlos?"],
    ["de", "Bis wann liefert ihr?"],
  ] as const

  it.each(details)("keeps the %s detail %j as its own question and all four standard questions (AC5, AC8)", (language, question) => {
    const site = language === "de" ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
    expect(items[1].links).toEqual([{ label: "Poke Bowl", path: "/tags/poke-bowl" }])
  })

  // The near-exact wordings still answer the delivery or takeout question (no second one, E5).
  it.each([
    ["en", "Do you offer delivery?"],
    ["de", "Liefert ihr?"],
  ] as const)("still takes the %s home's near-exact %j as the delivery or takeout question", (language, question) => {
    const site = language === "de" ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site).filter((_, i) => i !== 2)])
  })

  // The other plain wordings share only the topic: without key they stay next to all four (TP.QF0.11), with key
  // "service" they take the delivery or takeout slot.
  it.each([
    ["en", "Do you deliver?"],
    ["de", "Bietet ihr Lieferung an?"],
    ["de", "Liefert ihr sofort?"],
    ["de", "Liefert ihr auch nach Hause?"],
    ["de", "Liefert ihr nach Hause?"],
  ] as const)("keeps the %s home's %j without key next to all four, and with key 'service' in its slot", (language, question) => {
    keepsAllFour(siteOf(language), question)
    keyedTakes(siteOf(language), question, "service")
  })

  it.each([
    ["de", ["Ist die Lieferung kostenlos?", "Liefert ihr auch sonntags?", "Liefert ihr nach Bonn?"]],
    ["en", ["Is delivery free?", "Do you deliver on Sundays?", "Do you deliver outside the city?"]],
  ] as const)("renders a %s home with these details plus all four standard questions, one FAQPage without duplicates", async (language, own) => {
    const site = language === "de" ? standard : english
    replaySiteApi({ status: 200, body: { data: { items: site } } })
    const html = await renderSiteFaq({ extraItems: own.map((question) => ({ question, answer: "Own answer." })) })
    expect(html.match(/<details>/g)).toHaveLength(7)
    expect(html.match(/<script/g)).toHaveLength(1)
    const names = jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)
    expect(names).toEqual([...own, ...questions(site)])
    expect(new Set(names).size).toBe(7)
  })
})

// TP.QF0.7 (found in TP.7 run 5): a question about one place, day or time that no detail word list named ("to Bonn",
// "downtown", "ins Büro", "in the evening", "bis 22 Uhr") took the delivery or takeout slot, so the home had 4 items and
// no "Do you offer delivery or takeout?" / "Liefert ihr oder kann ich abholen?" (AC5). Now only a plain delivery or pickup
// question takes that slot: every other word must be a small generic one ("do", "you", "auch", "bei euch", ...).
describe("merge with the home's own questions: a place or time is a delivery detail (TP.QF0.7)", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const details = [
    ["en", "Do you deliver to Bonn?"],
    ["en", "Do you deliver in Bonn?"],
    ["en", "Do you deliver to Cleveland?"],
    ["en", "Do you deliver to University Circle?"],
    ["en", "Do you deliver downtown?"],
    ["en", "Do you deliver to my office?"],
    ["en", "Do you deliver to offices?"],
    ["en", "Can you deliver to my hotel?"],
    ["en", "Do you deliver in the evening?"],
    ["en", "Do you deliver after 10pm?"],
    ["en", "Do you have delivery times?"],
    ["de", "Liefert ihr auch abends?"],
    ["de", "Liefert ihr am Abend?"],
    ["de", "Liefert ihr bis 22 Uhr?"],
    ["de", "Liefert ihr in die Südstadt?"],
    ["de", "Liefert ihr ins Büro?"],
    ["de", "Liefert ihr auch ins Büro?"],
    ["de", "Liefert ihr auch zu mir ins Hotel?"],
    ["de", "Gibt es Lieferzeiten?"],
  ] as const

  it.each(details)("keeps the %s question %j as its own and all four standard questions (5 items, AC5)", (language, question) => {
    const site = language === "de" ? standard : english
    const items = mergeFaq(site, [{ question, answer: "No." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
    expect(items[0].answer).toBe("No.")
    expect(items[1].links).toEqual([{ label: "Poke Bowl", path: "/tags/poke-bowl" }])
  })

  // The plain wordings share only the topic: without key they stay next to all four (TP.QF0.11), with key "service"
  // they take the delivery or takeout slot.
  it.each([
    ["en", "Do you deliver?"],
    ["en", "Do you also offer delivery?"],
    ["en", "Do you have a delivery service?"],
    ["en", "Can I pick up my order?"],
    ["en", "Do you do takeaway?"],
    ["en", "Is pickup available?"],
    ["de", "Liefern Sie auch?"],
    ["de", "Gibt es einen Lieferdienst?"],
    ["de", "Kann man bei euch abholen?"],
    ["de", "Ist Abholung möglich?"],
    ["de", "Kann ich mein Essen auch selbst abholen?"],
    ["de", "Liefert ihr auch zu mir nach Hause?"],
  ] as const)("keeps the %s home's %j without key next to all four, and with key 'service' in its slot", (language, question) => {
    keepsAllFour(siteOf(language), question)
    keyedTakes(siteOf(language), question, "service")
  })

  it.each([
    ["de", ["Liefert ihr nach Bonn?", "Liefert ihr ins Büro?", "Liefert ihr bis 22 Uhr?"]],
    ["en", ["Do you deliver to Bonn?", "Do you deliver downtown?", "Do you deliver after 10pm?"]],
  ] as const)("renders a %s home with these questions plus all four standard ones, one FAQPage without duplicates", async (language, own) => {
    const site = language === "de" ? standard : english
    replaySiteApi({ status: 200, body: { data: { items: site } } })
    const html = await renderSiteFaq({ extraItems: own.map((question) => ({ question, answer: "No." })) })
    expect(html.match(/<details>/g)).toHaveLength(7)
    expect(html.match(/<script/g)).toHaveLength(1)
    const names = jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)
    expect(names).toEqual([...own, ...questions(site)])
  })
})

// TP.QF0.7 DW2 (TP.QF0.8 run 5): these wordings got the standard areas or meals question added a second time.
describe("merge with the home's own questions: TP.QF0.8 run 5 wordings (TP.QF0.7 DW2)", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const without = (site: SiteFaqItem[], index: number) => questions(site).filter((_, i) => i !== index)

  it.each([
    ["areas", "en", "Which cities do you deliver to?"],
    ["areas", "en", "What towns do you deliver to?"],
    ["areas", "de", "In welche Städte liefert ihr?"],
    ["meals", "en", "What do you cook?"],
    ["meals", "de", "Was kocht ihr?"],
  ] as const)("keeps the home's %s question (%s) %j without key next to all four, and with its key in its slot (TP.QF0.11)", (key, language, question) => {
    const site = language === "de" ? standard : english
    keepsAllFour(site, question)
    expect(keyedTakes(site, question, key).map((item) => item.question)).toEqual([question, ...without(site, key === "areas" ? 3 : 1)])
  })

  it.each([
    ["en", "Do you deliver outside the city?"],
    ["de", "Liefert ihr in die Südstadt?"],
    ["de", "Bietet ihr Kochkurse an?"],
  ] as const)("still keeps %s %j as its own question and all four standard ones", (language, question) => {
    const site = language === "de" ? standard : english
    expect(mergeFaq(site, [{ question, answer: "Own answer." }]).map((item) => item.question)).toEqual([question, ...questions(site)])
  })
})

// TP.QF0.7 DW3, Nico's decision (30 Nov): recommend, popular, best seller, try and special wordings ask the known-for
// question. TP.QF0.11 (Nico, 30 Nov, later): without key they never replace "What are you known for?" (both stay, the dish
// links on the standard one); with key "known_for" the dish links go under the site's own question.
describe("merge with the home's own questions: recommend and popular are the known-for question (TP.QF0.7 DW3)", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)

  it.each([
    ["en", "What do you recommend?"],
    ["en", "What's your most popular dish?"],
    ["en", "What are your best sellers?"],
    ["en", "What is your bestseller?"],
    ["en", "What should I try?"],
    ["en", "What makes you special?"],
    ["de", "Was empfehlt ihr?"],
    ["de", "Was ist euer beliebtestes Gericht?"],
    ["de", "Was ist euer Bestseller?"],
    ["de", "Was sollte ich unbedingt probieren?"],
    ["de", "Was macht euch besonders?"],
  ] as const)("keeps the %s home's %j without key next to all four; with key 'known_for' the dish links move to it (AC6, AC8)", (language, question) => {
    const site = language === "de" ? standard : english
    keepsAllFour(site, question)
    const items = keyedTakes(site, question, "known_for")
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site).slice(1)])
    expect(items[0]).toEqual({ question, answer: "Own answer.", links: [{ label: "Poke Bowl", path: "/tags/poke-bowl" }] })
  })

  it.each([
    ["en", "Which dish do you recommend for kids?"],
    ["en", "What do you recommend for vegans?"],
    ["en", "What's the best way to order?"],
    ["en", "Do you have daily specials?"],
    ["en", "Which delivery option do you recommend?"],
    ["de", "Was empfehlt ihr zum Abendessen?"],
    ["de", "Welche vegane Pizza empfehlt ihr?"],
  ] as const)("keeps the narrower %s %j as its own question with all four standard ones", (language, question) => {
    const site = language === "de" ? standard : english
    expect(mergeFaq(site, [{ question, answer: "Own answer." }]).map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  it("renders an English home that asks 'What do you recommend?' (key known_for) with one known-for question carrying the dish links", async () => {
    replaySiteApi({ status: 200, body: { data: { items: english } } })
    const html = await renderSiteFaq({ extraItems: [{ key: "known_for", question: "What do you recommend?", answer: "Our poke bowls." }] })
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html).not.toContain("What are you known for?")
    expect(html).toContain('<li><a href="/tags/poke-bowl">Poke Bowl</a></li>')
    // DW5: the answer names "poke bowls", so the JSON-LD doesn't repeat the label.
    expect(jsonLd(html).mainEntity[0].acceptedAnswer.text).toBe("Our poke bowls.")
  })
})

// TP.QF0.7 DW4: a dish page that left live (a draft) loses its home link through GET /tag-pages, the list its 404 and
// the sitemap read, even while /faq still links it.
describe("known-for links only for live dish pages (TP.QF0.7 DW4)", () => {
  const links = [{ label: "Poke Bowl", path: "/tags/poke-bowl" }, { label: "Acai Bowl", path: "/tags/acai-bowl" }, { label: "Speisekarte", path: "/speisekarte" }]
  const items = [{ ...standard[0], links }, ...standard.slice(1)]

  it("drops a /tags link the live list doesn't have, keeps the others and every non-dish link", () => {
    const live = liveDishLinks(items, [{ slug: "poke-bowl", keyword: "Poke Bowl", updatedAt: null }])
    expect(live[0].links).toEqual([links[0], links[2]])
    expect(live.slice(1)).toEqual(standard.slice(1))
  })

  it("keeps /faq's links when the list failed (null), and drops every dish link when no page is live", () => {
    expect(liveDishLinks(items, null)[0].links).toEqual(links)
    expect(liveDishLinks(items, [])[0].links).toEqual([links[2]])
  })

  it("renders the home FAQ without the drafted page's link", async () => {
    vi.stubGlobal("fetch", async (input: string) => {
      const url = new URL(input)
      const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } })
      if (url.pathname.endsWith("/faq")) return json({ data: { items } })
      if (url.pathname.endsWith("/tag-pages")) return json({ data: [{ slug: "poke-bowl", keyword: "Poke Bowl", updatedAt: null }] })
      return new Response("{}", { status: 404 })
    })
    const html = await renderSiteFaq()
    expect(html).toContain('href="/tags/poke-bowl"')
    expect(html).not.toContain("/tags/acai-bowl")
  })
})

// TP.QF0.7 DW5: the known-for answer in the FAQPage JSON-LD names each dish once.
describe("FAQPage answer text names each dish once (TP.QF0.7 DW5)", () => {
  const text = (answer: string, labels: string[]) =>
    faqPage([{ question: "Q?", answer, links: labels.map((label, i) => ({ label, path: `/tags/${i}` })) }]).mainEntity[0].acceptedAnswer.text

  it("doesn't append a label the answer already names (any case, plural)", () => {
    expect(text("Fresh Poke Bowls and Hawaiian curry.", ["Poke Bowl", "Hawaiian Curry"])).toBe("Fresh Poke Bowls and Hawaiian curry.")
  })

  it("appends only the labels the answer doesn't name, each once", () => {
    expect(text("Fresh Poke Bowls.", ["Poke Bowl", "Acai Bowl", "Acai Bowl"])).toBe("Fresh Poke Bowls. Acai Bowl")
    expect(text("Our pizzas.", [])).toBe("Our pizzas.")
  })
})

// TP.QF0.8 (found in TP.7 run 5): more usual wordings still got a second standard question next to the site's own:
// areas "Which cities do you deliver to?", meals "What do you cook?" / "Was kocht ihr?", and known-for wordings
// (recommend, try, best seller, most popular, what makes you special), whose dish links went to the added standard
// "What are you known for?" instead of the site's own question (AC8, E5, TP.QF0.5).
describe("merge with the home's own questions: TP.QF0.8 wordings", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const without = (site: SiteFaqItem[], index: number) => questions(site).filter((_, i) => i !== index)
  const keys = ["known_for", "meals", "service", "areas"] as const
  const siteFor = (language: "de" | "en") => (language === "de" ? standard : english)
  const poke = [{ label: "Poke Bowl", path: "/tags/poke-bowl" }]

  const cases = [
    ["areas", "en", "Which cities do you deliver to?"],
    ["areas", "en", "What towns do you deliver to?"],
    ["areas", "de", "In welche Städte liefert ihr?"],
    ["areas", "de", "Welche Stadtteile beliefert ihr?"],
    ["meals", "en", "What do you cook?"],
    ["meals", "de", "Was kocht ihr?"],
    ["known_for", "en", "What do you recommend?"],
    ["known_for", "de", "Was empfehlt ihr?"],
    ["known_for", "en", "What should I try?"],
    ["known_for", "de", "Was sollte ich unbedingt probieren?"],
    ["known_for", "en", "What are your best sellers?"],
    ["known_for", "en", "What is your bestseller?"],
    ["known_for", "de", "Was ist euer Bestseller?"],
    ["known_for", "en", "What's your most popular dish?"],
    ["known_for", "de", "Was ist euer beliebtestes Gericht?"],
    ["known_for", "en", "What makes you special?"],
    ["known_for", "de", "Was macht euch besonders?"],
  ] as const

  it.each(cases)("keeps the home's %s question (%s) %j without key next to all four; with its key in its slot, the dish links once (TP.QF0.11)", (key, language, question) => {
    const site = siteFor(language)
    expect(keepsAllFour(site, question)[1].links).toEqual(poke)
    const items = keyedTakes(site, question, key)
    expect(items.map((item) => item.question)).toEqual([question, ...without(site, keys.indexOf(key))])
    expect((key === "known_for" ? items[0] : items[1]).links).toEqual(poke)
  })

  it.each([
    ["en", "Which cities do you deliver to?"],
    ["en", "What do you cook?"],
    ["en", "What do you recommend?"],
  ] as const)("never lets %s %j take a slot when /faq lists the standard questions in another order", (language, question) => {
    const site = siteFor(language)
    const reordered = [site[3], site[1], site[2], site[0]]
    keepsAllFour(reordered, question)
  })

  // Still their own question: the place details of TP.QF0.6 (now that "city" and "Stadt" are area words), a narrower
  // recommendation (a diet, a drink, a meal of the day), daily specials, and the ticket's borderline wordings.
  it.each([
    "Do you deliver outside the city?",
    "Liefert ihr außerhalb der Stadt?",
    "What do you recommend for vegans?",
    "Which wine do you recommend?",
    "Welchen Wein empfehlt ihr?",
    "What do you recommend for lunch?",
    "What are today's specials?",
    "Do you cook with organic ingredients?",
    "What's the most popular time to visit?",
    "Where do you serve?",
    "Was bietet ihr an?",
  ])("keeps %j as its own question and all four standard questions", (question) => {
    const site = /[äöüß]|ihr|euch|euer|Stadt/.test(question) ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  // TP.QF0.7 review: a question about one city, town or village place took the areas slot once "city", "Stadt" and
  // "Dorf" were area words, so the home lost "What areas do you serve?". Town words count only with what or which now.
  it.each([
    ["en", "Do you deliver to Oklahoma City?"],
    ["en", "Do you deliver to the city centre?"],
    ["en", "Do you deliver to my village?"],
    ["en", "Do you deliver into town?"],
    ["de", "Liefert ihr in die Stadtmitte?"],
    ["de", "Liefert ihr in unser Dorf?"],
    ["de", "Liefert ihr in die Stadt?"],
  ] as const)("keeps the %s one-place question %j as its own and all four standard questions (AC5)", (language, question) => {
    const site = siteFor(language)
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  it.each([
    ["en", "Which cities do you serve?"],
    ["de", "Welche Dörfer beliefert ihr?"],
  ] as const)("keeps the %s home's %j without key next to all four, and with key 'areas' in the areas slot", (language, question) => {
    keepsAllFour(siteFor(language), question)
    expect(keyedTakes(siteFor(language), question, "areas").map((item) => item.question)).toEqual([question, ...without(siteFor(language), 3)])
  })

  it.each(["de", "en"] as const)("renders a whole %s home of these wordings with their keys: four questions, one FAQPage, the dish links on the site's own known-for question", async (language) => {
    const dishLinks = [
      { label: "Poke Bowl", path: "/tags/poke-bowl" },
      { label: "Acai Bowl", path: "/tags/acai-bowl" },
      { label: "Hawaiian Curry", path: "/tags/hawaiian-curry" },
      { label: "Sweet Bowl", path: "/tags/sweet-bowl" },
    ]
    const site = siteFor(language).map((item) => (item.key === "known_for" ? { ...item, links: dishLinks } : item))
    const own: ExtraFaqItem[] =
      language === "de"
        ? [
            { key: "known_for", question: "Was empfehlt ihr?", answer: "Die Poke Bowl." },
            { key: "meals", question: "Was kocht ihr?", answer: "Bowls und Currys." },
            { key: "areas", question: "In welche Städte liefert ihr?", answer: "Berlin und Potsdam." },
          ]
        : [
            { key: "known_for", question: "What do you recommend?", answer: "The poke bowl." },
            { key: "meals", question: "What do you cook?", answer: "Bowls and curries." },
            { key: "areas", question: "Which cities do you deliver to?", answer: "Berlin and Potsdam." },
          ]
    replaySiteApi({ status: 200, body: { data: { items: site } } })
    const html = await renderSiteFaq({ extraItems: own })
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html.match(/<script/g)).toHaveLength(1)
    for (const link of dishLinks) expect(html.match(new RegExp(`href="${link.path}"`, "g"))).toHaveLength(1)
    const names = jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)
    expect(names).toEqual([...own.map((item) => item.question), site[2].question])
    expect(mergeFaq(site, own)[0].links).toEqual(dishLinks)
  })
})

// TP.QF0.9 (found in TP.7 run 6): TP.QF0.7's allow-list counted every word outside it as a detail, so plain "do you
// deliver or offer pickup at all?" wordings ("Can I get my food delivered?", "Is takeaway possible?", "Kann man bei euch
// bestellen und abholen?") and ones naming the restaurant ("Does Trattoria Bella deliver?", v0's likely wording) kept
// their own slot and the standard "Do you offer delivery or takeout?" / "Liefert ihr oder kann ich abholen?" was added
// a second time (E5, AC8). TP.QF0.11 (Nico, 30 Nov): without key these share only the topic, so they stay next to all
// four standard questions (the repeat is accepted); with key "service" they take its slot. mergeFaq no longer reads the
// restaurant's name: no word rule is left for it to change.
describe("merge with the home's own questions: plain delivery wordings outside the allow-list (TP.QF0.9)", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const without = (site: SiteFaqItem[], index: number) => questions(site).filter((_, i) => i !== index)
  const plain = [
    ["en", "Can I get my food delivered?"],
    ["en", "Can I have my order delivered?"],
    ["en", "Can we get delivery?"],
    ["en", "Can I get takeout?"],
    ["en", "Is takeaway possible?"],
    ["en", "Is pickup possible?"],
    ["en", "Do you guys deliver?"],
    ["de", "Kann ich mir das Essen liefern lassen?"],
    ["de", "Kann ich mir Essen liefern lassen?"],
    ["de", "Kann man bei euch bestellen und abholen?"],
    // Nico, 30 Nov: an unknown word never makes it a detail, only a place, number, day, time or fee does. So does
    // "curbside", and so does a name the home's question gives the restaurant other than its project name.
    ["en", "Do you offer curbside pickup?"],
    ["en", "Does Pizza Roma deliver?"],
  ] as const
  const named = [
    ["en", "Does Trattoria Bella deliver?"],
    ["en", "Does Trattoria Bella offer delivery?"],
    ["en", "Does Trattoria Bella offer takeout?"],
    ["de", "Liefert Trattoria Bella?"],
    ["de", "Bietet Trattoria Bella Lieferung an?"],
  ] as const

  it.each([...plain, ...named])("keeps the %s home's %j without key next to all four, and with key 'service' in its slot", (language, question) => {
    const site = language === "de" ? standard : english
    keepsAllFour(site, question)
    expect(keyedTakes(site, question, "service").map((item) => item.question)).toEqual([question, ...without(site, 2)])
  })

  // A place, time or detail still keeps the standard question (TP.QF0.6/TP.QF0.7), also with the name or these words.
  it.each([
    ["en", "Does Trattoria Bella deliver to Bonn?"],
    ["en", "Can I get my food delivered to my office?"],
    ["en", "Can I get takeout after 10pm?"],
    ["en", "Is delivery possible on Sundays?"],
    ["de", "Liefert Trattoria Bella nach Bonn?"],
    ["de", "Kann ich mir das Essen ins Büro liefern lassen?"],
    ["de", "Kann man bei euch bis 22 Uhr bestellen und abholen?"],
  ] as const)("keeps the %s question %j as its own and all four standard questions", (language, question) => {
    const site = language === "de" ? standard : english
    const items = mergeFaq(site, [{ question, answer: "No." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  it.each(["de", "en"] as const)("renders a %s home asking with the restaurant's name: five questions without key, four with key 'service', one FAQPage", async (language) => {
    const site = language === "de" ? standard : english
    const question = language === "de" ? "Liefert Trattoria Bella?" : "Does Trattoria Bella deliver?"
    replaySiteApi({ status: 200, body: { data: { items: site } } })
    const html = await renderSiteFaq({ extraItems: [{ question, answer: "Own answer." }] })
    expect(html.match(/<details>/g)).toHaveLength(5)
    expect(html.match(/<script/g)).toHaveLength(1)
    expect(jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)).toEqual([question, ...questions(site)])
    const keyed = await renderSiteFaq({ extraItems: [{ key: "service", question, answer: "Own answer." }] })
    expect(keyed.match(/<details>/g)).toHaveLength(4)
    expect(jsonLd(keyed).mainEntity.map((entity: { name: string }) => entity.name)).toEqual([question, ...without(site, 2)])
  })
})

// TP.QF0.10 (found in TP.7 run 6, fixed on TP.QF0.9's branch): the areas words lacked range, suburbs and "-bereich",
// and the known-for rules lacked what to order, what sets the restaurant apart, what guests love most, its classic and
// its favourite dish. So the standard areas or known-for question was added next to the home's own one (E5, AC8), and
// the dish links stayed on the added standard known-for question instead of moving to the home's own.
describe("merge with the home's own questions: areas and known-for wordings (TP.QF0.10)", () => {
  const questions = (site: SiteFaqItem[]) => site.map((item) => item.question)
  const without = (site: SiteFaqItem[], index: number) => questions(site).filter((_, i) => i !== index)
  const dishLinks = (site: SiteFaqItem[]) => site[0].links.filter(sitePath)

  it.each([
    ["en", "What's your delivery range?"],
    ["en", "Which suburbs do you deliver to?"],
    ["en", "Which suburbs do you serve?"],
    ["de", "Was ist euer Lieferbereich?"],
    ["de", "In welchem Bereich liefert ihr?"],
  ] as const)("keeps the %s home's %j without key next to all four, and with key 'areas' in the areas slot (TP.QF0.11)", (language, question) => {
    const site = language === "de" ? standard : english
    keepsAllFour(site, question)
    expect(keyedTakes(site, question, "areas").map((item) => item.question)).toEqual([question, ...without(site, 3)])
  })

  it.each([
    ["en", "What should I order?"],
    ["en", "What sets you apart?"],
    ["en", "What do guests love most?"],
    ["en", "What's your favourite dish?"],
    ["en", "What's your classic dish?"],
    ["de", "Was ist euer Klassiker?"],
    ["de", "Was bestellen eure Gäste am liebsten?"],
    ["de", "Was ist euer Lieblingsgericht?"],
    ["de", "Was sollte ich bestellen?"],
  ] as const)("keeps the %s home's %j without key next to all four; with key 'known_for' the dish links move to it (TP.QF0.11)", (language, question) => {
    const site = language === "de" ? standard : english
    keepsAllFour(site, question)
    const items = mergeFaq(site, [{ key: "known_for", question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...without(site, 0)])
    expect(dishLinks(site).length).toBeGreaterThan(0)
    expect(items[0].links).toEqual(dishLinks(site))
    expect(items.slice(1).every((item) => !item.links?.some((link) => link.path.startsWith("/tags/")))).toBe(true)
  })

  // Narrower or other questions keep their own slot and all four standard questions stay.
  it.each([
    ["en", "What's your price range?"],
    ["en", "Do you deliver to the suburbs of Bonn?"],
    ["en", "What should I order for a vegan guest?"],
    ["en", "What's the best way to order?"],
    ["en", "Which wine do guests love most?"],
    ["en", "Which payment method should I use to order?"],
    ["de", "Welche Weine empfehlt ihr?"],
    ["de", "Wann sollte ich bestellen?"],
    ["de", "Wie kann ich bestellen?"],
  ] as const)("keeps the %s question %j as its own and all four standard questions", (language, question) => {
    const site = language === "de" ? standard : english
    const items = mergeFaq(site, [{ question, answer: "Own answer." }])
    expect(items.map((item) => item.question)).toEqual([question, ...questions(site)])
  })

  it.each(["de", "en"] as const)("renders a %s home asking what guests order most (key known_for): four questions, the dish links once, under the home's question", async (language) => {
    const site = language === "de" ? standard : english
    const question = language === "de" ? "Was bestellen eure Gäste am liebsten?" : "What do guests love most?"
    replaySiteApi({ status: 200, body: { data: { items: site } } })
    const html = await renderSiteFaq({ extraItems: [{ key: "known_for", question, answer: "Own answer." }] })
    expect(html.match(/<details>/g)).toHaveLength(4)
    expect(html.match(/<script/g)).toHaveLength(1)
    for (const link of dishLinks(site)) expect(html.match(new RegExp(`href="${link.path}"`, "g"))).toHaveLength(1)
    const names = jsonLd(html).mainEntity.map((entity: { name: string }) => entity.name)
    expect(names).toEqual([question, ...without(site, 0)])
  })
})
