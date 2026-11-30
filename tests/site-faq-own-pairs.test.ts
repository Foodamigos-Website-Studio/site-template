// TP.QF0.13: two or more of the site's own questions without key. Each own question stands in for one standard question
// at most, decided by the question alone (word for word first, else the first in /faq's order it asks in fewer words).
// A second own question of a topic whose slot is taken stays as a repeat: it never falls through to another topic, so
// which standard questions show never depends on the order or number of the site's own questions (AC5, AC8, the owner's
// never-drop rule).
import { describe, expect, it } from "vitest"

import corpus from "./fixtures/home-faq-wordings.json"
import run7 from "./fixtures/home-faq-wordings-run7.json"
import faqFixture from "./fixtures/site-api/faq.json"

import { mergeFaq, sitePath } from "@/lib/site-faq"
import type { SiteFaqItem, SiteFaqKey } from "@/lib/studio-api"

type Wording = { lang: "en" | "de"; question: string; expected: string }

const german = faqFixture.data.items as SiteFaqItem[]
const english: SiteFaqItem[] = [
  { ...german[0], question: "What are you known for?" },
  { ...german[1], question: "What meals do you serve?" },
  { ...german[2], question: "Do you offer delivery or takeout?" },
  { ...german[3], question: "What areas do you serve?" },
]
const own = (question: string) => ({ question, answer: "Own answer." })
const questions = (items: { question: string }[]) => items.map((item) => item.question)

/** The test's own reading: an own question's one topic (the same words, else the first standard it asks in fewer words). */
function words(text: string): string[] {
  return text.normalize("NFKC").toLocaleLowerCase().split(/[\p{P}\p{S}\s]+/u).filter((word) => word !== "")
}
function topic(question: string, site: SiteFaqItem[]): SiteFaqKey | null {
  const exact = site.find((item) => words(item.question).join("") === words(question).join(""))
  if (exact) return exact.key
  const ownWords = new Set(words(question))
  const subset = site.find((item) => {
    const standardWords = new Set(words(item.question))
    return ownWords.size >= 2 && ownWords.size <= standardWords.size && [...ownWords].every((word) => standardWords.has(word))
  })
  return subset?.key ?? null
}

/** The standard questions a merge must show after the own ones: every one whose topic no own question asks. */
function expectedStandard(site: SiteFaqItem[], owns: string[]) {
  const taken = new Set(owns.map((question) => topic(question, site)))
  return site.filter((item) => !taken.has(item.key) && !owns.some((question) => words(question).join("") === words(item.question).join("")))
}

function checkMerge(site: SiteFaqItem[], owns: string[]) {
  const items = mergeFaq(site, owns.map(own))
  const shown = questions(items)
  expect(shown.slice(0, owns.length)).toEqual(owns)
  expect(shown.slice(owns.length)).toEqual(questions(expectedStandard(site, owns)))
  // The dish links exactly once, on the standard known-for question or the own question that took its slot.
  const dishLinks = site.find((item) => item.key === "known_for")!.links.filter(sitePath)
  const tagLinks = items.flatMap((item) => (item.links ?? []).filter((link) => link.path.startsWith("/tags/")))
  expect(tagLinks).toEqual(dishLinks)
  return shown
}

describe("two own questions without key never replace another topic's standard question (TP.QF0.13)", () => {
  it("Site A (de): 'Kann ich abholen?' then 'Liefert ihr?' keeps 'In welche Gegenden liefert ihr?' (the finding)", () => {
    const shown = checkMerge(german, ["Kann ich abholen?", "Liefert ihr?"])
    expect(shown).toEqual([
      "Kann ich abholen?",
      "Liefert ihr?",
      "Wofür seid ihr bekannt?",
      "Welche Gerichte gibt es bei euch?",
      "In welche Gegenden liefert ihr?",
    ])
  })

  it("Site A (de): the same two in the other order show the same standard questions", () => {
    const shown = checkMerge(german, ["Liefert ihr?", "Kann ich abholen?"])
    expect(shown.slice(2)).toEqual(["Wofür seid ihr bekannt?", "Welche Gerichte gibt es bei euch?", "In welche Gegenden liefert ihr?"])
  })

  it.each([
    [["What do you serve?", "Do you serve?"]],
    [["Do you serve?", "What do you serve?"]],
  ])("Site B (en): %j keeps 'What areas do you serve?' (the finding, both orders)", (owns) => {
    const shown = checkMerge(english, owns)
    expect(shown.slice(2)).toEqual(["What are you known for?", "Do you offer delivery or takeout?", "What areas do you serve?"])
  })

  it("an own question that asks the areas question word for word still takes the areas slot, next to a fewer-words one", () => {
    const shown = checkMerge(english, ["Do you serve?", "What areas do you serve?"])
    expect(shown.slice(2)).toEqual(["What are you known for?", "Do you offer delivery or takeout?"])
  })

  it("three own questions of one topic: one stands in, the other two stay as repeats, all other topics kept", () => {
    const shown = checkMerge(german, ["Liefert ihr?", "Liefert ihr?".replace("?", " oder?"), "Kann ich abholen?"])
    expect(shown.slice(3)).toEqual(questions(german.filter((item) => item.key !== "service")))
  })
})

describe("every pair of corpus wordings, in both orders: the shown standard questions follow each question's one topic", () => {
  const all = [...(corpus as Wording[]), ...(run7 as Wording[])]

  for (const lang of ["de", "en"] as const) {
    it(`${lang}: no pair drops a standard question no own question asks, and the order never matters`, () => {
      const site = lang === "de" ? german : english
      // Each wording with its own topic once; pairs of distinct wordings, both orders.
      const list = all.filter((wording) => wording.lang === lang).map((wording) => wording.question)
      let pairs = 0
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = mergeFaq(site, [own(list[i]), own(list[j])])
          const b = mergeFaq(site, [own(list[j]), own(list[i])])
          const expected = questions(expectedStandard(site, [list[i], list[j]]))
          if (questions(a).slice(2).join("|") !== expected.join("|")) expect([list[i], list[j], questions(a)]).toEqual([list[i], list[j], [list[i], list[j], ...expected]])
          if (questions(b).slice(2).join("|") !== expected.join("|")) expect([list[j], list[i], questions(b)]).toEqual([list[j], list[i], [list[j], list[i], ...expected]])
          pairs++
        }
      }
      expect(pairs).toBeGreaterThan(1000)
    })
  }
})
