// The home FAQ wording corpus (TP.QF0.9 + TP.QF0.10, Nico, 30 Nov): the 339 wordings the three testers probed in TP.7
// runs 4–6, plus run 3's regression ("Kann man bei euch bestellen und abholen?"). Each is the home's own question, passed
// WITHOUT key, merged with the recorded /faq (German: tests/fixtures/site-api/faq.json; English: the same items with the
// English standard questions, as in tests/site-faq.test.tsx) and the restaurant's name from /project ("Trattoria Bella").
// Keep this corpus as the regression guard for any later change to lib/site-faq.ts: no case may be skipped or loosened.
//
// expected = a key ("known_for", "meals", "service", "areas"): 4 items, that standard question dropped, and for known_for
//   the dish links on the home's own question.
// expected = "none": 5 items, all 4 standard questions kept.
// expected = "either": 4 or 5 items, never a missing topic, never the same topic twice.
import { describe, expect, it } from "vitest"

import corpus from "./fixtures/home-faq-wordings.json"
import faqFixture from "./fixtures/site-api/faq.json"

import { mergeFaq, sitePath } from "@/lib/site-faq"
import type { SiteFaqItem, SiteFaqKey } from "@/lib/studio-api"

type Wording = { lang: "en" | "de"; question: string; expected: SiteFaqKey | "none" | "either" }

const german = faqFixture.data.items as SiteFaqItem[]
const english: SiteFaqItem[] = [
  { ...german[0], question: "What are you known for?" },
  { ...german[1], question: "What meals do you serve?" },
  { ...german[2], question: "Do you offer delivery or takeout?" },
  { ...german[3], question: "What areas do you serve?" },
]
const restaurant = "Trattoria Bella"
const wordings = corpus as Wording[]
const OWN_ANSWER = "Own answer."

function merged({ lang, question }: Wording) {
  const site = lang === "de" ? german : english
  return { site, items: mergeFaq(site, [{ question, answer: OWN_ANSWER }], { restaurant }) }
}

/** The questions a merge must show when the home's own question takes `key`'s slot (or none). */
function expectedQuestions(site: SiteFaqItem[], question: string, key: SiteFaqKey | null) {
  return [question, ...site.filter((item) => item.key !== key).map((item) => item.question)]
}

function check(wording: Wording) {
  const { site, items } = merged(wording)
  const { question, expected } = wording
  const dishLinks = site.find((item) => item.key === "known_for")!.links.filter(sitePath)
  const tagLinks = (index: number) => (items[index].links ?? []).filter((link) => link.path.startsWith("/tags/"))
  // The home's own question always comes first, with its own answer, and no question shows twice.
  expect(items[0]).toMatchObject({ question, answer: OWN_ANSWER })
  expect(new Set(items.map((item) => item.question)).size).toBe(items.length)

  if (expected === "none") {
    expect(items.map((item) => item.question)).toEqual(expectedQuestions(site, question, null))
    expect(tagLinks(0)).toEqual([])
    return
  }
  if (expected === "either") {
    // Kept (5 items) or standing in for exactly one standard question (4 items): never two slots, never a topic missing
    // twice or shown twice, and the dish links shown once, under whichever question answers known-for.
    const options = [null, ...site.map((item) => item.key)].map((key) => expectedQuestions(site, question, key))
    expect(options).toContainEqual(items.map((item) => item.question))
    expect(items.flatMap((_, index) => tagLinks(index))).toEqual(dishLinks)
    return
  }
  expect(items.map((item) => item.question)).toEqual(expectedQuestions(site, question, expected))
  if (expected === "known_for") {
    expect(dishLinks.length).toBeGreaterThan(0)
    expect(items[0].links).toEqual(dishLinks)
  }
  for (let index = expected === "known_for" ? 1 : 0; index < items.length; index++) {
    if (items[index].question !== site.find((item) => item.key === "known_for")!.question) expect(tagLinks(index)).toEqual([])
  }
}

describe("home FAQ wording corpus (TP.QF0.9/TP.QF0.10: Nico's 339 wordings)", () => {
  it("holds all 339 wordings, each once, in the six groups", () => {
    expect(wordings).toHaveLength(339)
    expect(new Set(wordings.map((wording) => `${wording.lang}|${wording.question}`)).size).toBe(339)
    const groups = new Set(["known_for", "meals", "service", "areas", "none", "either"])
    expect(wordings.every((wording) => groups.has(wording.expected) && ["en", "de"].includes(wording.lang))).toBe(true)
  })

  for (const lang of ["en", "de"] as const) {
    for (const expected of ["service", "areas", "meals", "known_for", "none", "either"] as const) {
      const group = wordings.filter((wording) => wording.lang === lang && wording.expected === expected)
      describe(`${lang} · ${expected} (${group.length})`, () => {
        it.each(group.map((wording) => [wording.question, wording] as const))("%s", (_, wording) => check(wording))
      })
    }
  }
})
