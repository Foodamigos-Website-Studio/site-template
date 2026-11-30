// The home FAQ wording corpus: the 339 wordings the three testers probed in TP.7 runs 4–6 (TP.QF0.9 + TP.QF0.10), plus
// run 3's regression ("Kann man bei euch bestellen und abholen?"), and run 7's 161 own wordings (TP.QF0.11,
// home-faq-wordings-run7.json). Each is the home's own question, passed WITHOUT key, merged with the recorded /faq
// (German: tests/fixtures/site-api/faq.json; English: the same items with the English standard questions, as in
// tests/site-faq.test.tsx). Many name the restaurant ("Trattoria Bella"), as v0 would.
// Keep this corpus as the regression guard for any later change to lib/site-faq.ts: no case may be skipped or loosened.
//
// Nico's never-drop rule (TP.QF0.11, comment on F-TP, 30 Nov): without key, the home's own question replaces a standard
// question only when it asks it near-exactly (the same question, or every word of the shorter one is in the longer one:
// "Do you offer delivery?" for "Do you offer delivery or takeout?", E5). Otherwise both stay.
// expected = a key ("known_for", "meals", "service", "areas"): the own question first, then either 4 items (that topic's
//   standard question merged, near-exact only) or 5 (the standard question stays as a repeat). Never a standard question
//   of another topic dropped; the dish links exactly once, on whichever item answers known-for.
// expected = "none": 5 items, all 4 standard questions kept.
// expected = "either": 5 items, or 4 on a near-exact match; never a topic dropped by anything else.
import { describe, expect, it } from "vitest"

import corpus from "./fixtures/home-faq-wordings.json"
import run7 from "./fixtures/home-faq-wordings-run7.json"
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
const OWN_ANSWER = "Own answer."
const GROUPS = ["service", "areas", "meals", "known_for", "none", "either"] as const

/**
 * The test's own reading of "near-exact": the same words, or every word of the own question (2+) in the standard one.
 * Only the own question may be the shorter one: a standard question plus a detail is another question (TP.QF0.12).
 */
function words(text: string): Set<string> {
  return new Set(text.normalize("NFKC").toLocaleLowerCase().split(/[\p{P}\p{S}\s]+/u).filter((word) => word !== ""))
}
function nearExact(own: string, standard: string): boolean {
  const [shorter, longer] = [words(own), words(standard)]
  return shorter.size >= 2 && shorter.size <= longer.size && [...shorter].every((word) => longer.has(word))
}

function merged({ lang, question }: Wording) {
  const site = lang === "de" ? german : english
  return { site, items: mergeFaq(site, [{ question, answer: OWN_ANSWER }]) }
}

/** The questions a merge must show when the home's own question takes `key`'s slot (or none). */
function expectedQuestions(site: SiteFaqItem[], question: string, key: SiteFaqKey | null) {
  return [question, ...site.filter((item) => item.key !== key).map((item) => item.question)]
}

/** Checks one wording and says what it did: "merged" (4 items, a near-exact match) or "repeat" (5 items). */
function check(wording: Wording): "merged" | "repeat" {
  const { site, items } = merged(wording)
  const { question, expected } = wording
  const knownFor = site.find((item) => item.key === "known_for")!
  const dishLinks = knownFor.links.filter(sitePath)
  const tagLinks = (index: number) => (items[index].links ?? []).filter((link) => link.path.startsWith("/tags/"))
  // The home's own question always comes first, with its own answer, and no question shows twice.
  expect(items[0]).toMatchObject({ question, answer: OWN_ANSWER })
  expect(new Set(items.map((item) => item.question)).size).toBe(items.length)

  const shown = items.map((item) => item.question)
  // The standard questions the merge didn't add after the own question (the own question may be one word for word).
  const dropped = site.filter((item) => !shown.slice(1).includes(item.question))
  // Never more than one standard question dropped, and only one the own question asks near-exactly, of its own topic.
  expect(dropped.length).toBeLessThanOrEqual(1)
  if (dropped.length === 1) {
    expect(expected).not.toBe("none")
    if (expected !== "either") expect(dropped[0].key).toBe(expected)
    expect(nearExact(question, dropped[0].question)).toBe(true)
  }
  expect(shown).toEqual(expectedQuestions(site, question, dropped[0]?.key ?? null))

  // The dish links exactly once, on whichever item answers known-for (the own question when it took that slot).
  expect(items.flatMap((_, index) => tagLinks(index))).toEqual(dishLinks)
  const linked = dropped[0]?.key === "known_for" ? 0 : shown.indexOf(knownFor.question)
  expect(dishLinks.length).toBeGreaterThan(0)
  expect(tagLinks(linked)).toEqual(dishLinks)
  return dropped.length === 1 ? "merged" : "repeat"
}

for (const [name, list, size] of [
  ["TP.7 runs 3–6 (TP.QF0.9/TP.QF0.10)", corpus as Wording[], 339],
  ["TP.7 run 7 (TP.QF0.11)", run7 as Wording[], 161],
] as const) {
  describe(`home FAQ wording corpus: ${name}, ${size} wordings, without key`, () => {
    it(`holds all ${size} wordings, each once, in the six groups`, () => {
      expect(list).toHaveLength(size)
      expect(new Set(list.map((wording) => `${wording.lang}|${wording.question}`)).size).toBe(size)
      expect(list.every((wording) => GROUPS.includes(wording.expected) && ["en", "de"].includes(wording.lang))).toBe(true)
    })

    for (const lang of ["en", "de"] as const) {
      for (const expected of GROUPS) {
        const group = list.filter((wording) => wording.lang === lang && wording.expected === expected)
        describe(`${lang} · ${expected} (${group.length})`, () => {
          it.each(group.map((wording) => [wording.question, wording] as const))("%s", (_, wording) => {
            check(wording)
          })
        })
      }
    }
  })
}

describe("home FAQ wording corpus: all 500 together (TP.QF0.11)", () => {
  const all = [...(corpus as Wording[]), ...(run7 as Wording[])]

  it("never drops a standard question except for a near-exact match, and every 'none' keeps all four", () => {
    const counts: Record<string, { merged: number; repeat: number }> = {}
    for (const wording of all) {
      const group = `${wording.lang} · ${wording.expected}`
      counts[group] ??= { merged: 0, repeat: 0 }
      counts[group][check(wording)]++
    }
    expect(all).toHaveLength(500)
    expect(Object.entries(counts).filter(([group]) => group.endsWith("· none")).every(([, count]) => count.merged === 0)).toBe(true)
  })

  it("still merges the near-exact wordings (E5): 'Do you offer delivery?' → 4 items, delivery or takeout merged", () => {
    for (const question of ["Do you offer delivery?", "Do you offer takeout?"]) {
      expect(check({ lang: "en", question, expected: "service" })).toBe("merged")
    }
    expect(check({ lang: "en", question: "What are you known for?", expected: "known_for" })).toBe("merged")
  })

  it("reproduces TP.QF0.11: an own question of another topic never takes a standard question's slot", () => {
    for (const [lang, question] of [
      ["en", "What's the dish of the day?"],
      ["en", "What's your dish of the day?"],
      ["en", "What's Trattoria Bella's dish of the day?"],
      ["de", "Was ist die Empfehlung des Tages?"],
      ["de", "Was empfehlt ihr heute?"],
      ["en", "What is the most ordered dish?"],
      ["en", "What are your top dishes?"],
      ["de", "Was sind eure Top-Gerichte?"],
      ["en", "Do you deliver near me?"],
    ] as const) {
      const { site, items } = merged({ lang, question, expected: "none" })
      expect(items.map((item) => item.question)).toEqual(expectedQuestions(site, question, null))
      expect(items[0].links ?? []).toEqual([])
    }
  })
})

describe("home FAQ: an own question with a detail added to a standard question (TP.QF0.12, TP.7 run 8)", () => {
  // Found in TP.7 run 8: these own questions hold every word of a standard question plus a day, time, fee or "today"
  // detail. They ask a different question, so all four standard questions stay (5 items, AC5, AC8, never-drop rule).
  const longer = [
    ["en", "Do you offer delivery or takeout on Christmas Day?"],
    ["en", "Do you offer delivery or takeout after midnight?"],
    ["en", "What areas do you serve after 10 pm?"],
    ["en", "What areas do you serve and what is the delivery fee?"],
    ["de", "Liefert ihr am Sonntag oder kann ich abholen?"],
    ["de", "Liefert ihr oder kann ich abholen an Feiertagen?"],
    ["de", "In welche Gegenden liefert ihr nach 22 Uhr?"],
    ["de", "In welche Gegenden liefert ihr kostenlos?"],
    ["de", "Welche Gerichte gibt es bei euch heute?"],
  ] as const

  it.each(longer)("keeps all four standard questions next to the %s home's %j without key", (lang, question) => {
    const { site, items } = merged({ lang, question, expected: "none" })
    expect(items.map((item) => item.question)).toEqual(expectedQuestions(site, question, null))
    expect(check({ lang, question, expected: "none" })).toBe("repeat")
  })

  it("still lets an own question equal to or shorter than a standard one stand in for it (E5)", () => {
    for (const [lang, question, key] of [
      ["en", "Do you offer delivery?", "service"],
      ["en", "Do you offer delivery or takeout?", "service"],
      ["en", "What areas do you serve", "areas"],
      ["de", "Liefert ihr oder kann ich abholen?", "service"],
      ["de", "In welche Gegenden liefert ihr?", "areas"],
      ["de", "Welche Gerichte gibt es bei euch?", "meals"],
    ] as const) {
      expect(check({ lang, question, expected: key })).toBe("merged")
    }
  })
})
