// @vitest-environment jsdom
// SV.QF2.1 (Q&A round 2 on dev, site template 3e8432fa): the DE/EN switch sent every text to the translator on its own,
// without context, and names and short labels changed meaning. A German site on EN: the imprint's "Inhaber: Demo Demo"
// read "owner: Hide Hide", "Unternehmen" "Pursue", the /menu link "ZUR KARTE" "GO TO MAP", the contact form's "NACHRICHT"
// "NEWS". An English site on DE: the owner "Demo Demo" read "Verstecken Verstecken", the restaurant "FoodAmigos Studio V2
// DEV Test" "FoodAmigos Studio V2 Entwicklertest" in header and footer, the popup "Your table is waiting" "Ihr Tisch ist
// reserviert.". Names stay as stored; short labels get their restaurant-site meaning without the translator.
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { LegalBlocks } from "@/components/legal/legal-blocks"
import { PageTranslation } from "@/components/site/page-translation"
import type { LegalPage } from "@/lib/studio-api"
import { createPageTranslation, createTranslator, labelTranslation, nameTexts } from "@/lib/translation"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const read = (path: string) => readFileSync(join(import.meta.dirname, "..", path), "utf8")

// What Google answered for each text sent on its own (the finding); any other text comes back as "[target] text".
const GOOGLE: Record<string, Record<string, string>> = {
  en: { Inhaber: "owner", "Demo Demo": "Hide Hide", Unternehmen: "Pursue", "ZUR KARTE": "GO TO MAP", "Zur Karte": "Go to map", NACHRICHT: "NEWS", Nachricht: "News" },
  de: {
    Owner: "Eigentümer",
    Company: "Firma",
    "Demo Demo": "Verstecken Verstecken",
    "FoodAmigos Studio V2 DEV Test": "FoodAmigos Studio V2 Entwicklertest",
    "Your table is waiting": "Ihr Tisch ist reserviert.",
  },
}
const google = vi.fn(async (texts: string[], target: string) => texts.map((text) => GOOGLE[target]?.[text] ?? `[${target}] ${text}`))
const sent = () => google.mock.calls.flatMap(([texts]) => texts)

const NAME = "FoodAmigos Studio V2 DEV Test"
const project = { name: NAME }
const company = { name: NAME, business_profile: { legal_name: "Demo GmbH", owner: "Demo Demo" } }

/** The imprint's identity block as the site API sends it: the legal profile's values under the language's labels. */
function imprint(language: string, title: string, [legalName, owner]: [string, string]): LegalPage {
  return {
    page: "impressum",
    language,
    fallback: false,
    slug: "impressum",
    title,
    sections: [{ heading: null, blocks: [{ type: "definition_list", heading: null, items: [{ term: legalName, value: "Demo GmbH" }, { term: owner, value: "Demo Demo" }] }] }],
  }
}
const rows = () => [...document.querySelectorAll("dl > div")].map((row) => [row.querySelector("dt")!.textContent, row.querySelector("dd")!.textContent])

beforeEach(() => {
  google.mockClear()
})
afterEach(() => {
  document.body.innerHTML = ""
  window.localStorage.clear()
  vi.unstubAllGlobals()
})

describe("a German site on EN (SV.QF2.1)", () => {
  it("shows the imprint's stored company and owner, labelled Company and Owner", async () => {
    document.body.innerHTML = renderToStaticMarkup(createElement(LegalBlocks, { page: imprint("de", "Impressum", ["Unternehmen", "Inhaber"]) }))
    const page = createPageTranslation(() => document.body, createTranslator(google))

    await page.apply("en", "de")
    expect(sent()).toEqual(["Impressum"])
    expect(rows()).toEqual([
      ["Company", "Demo GmbH"],
      ["Owner", "Demo Demo"],
    ])

    await page.apply("de", "de")
    expect(rows()).toEqual([
      ["Unternehmen", "Demo GmbH"],
      ["Inhaber", "Demo Demo"],
    ])
  })

  it("keeps the owner in an imprint v0 restyled without any mark: 'Inhaber: Demo Demo' reads 'Owner: Demo Demo'", async () => {
    document.body.innerHTML = `<p>Inhaber: Demo Demo</p><p><span>Unternehmen</span>: <span>Demo GmbH</span></p>`
    const page = createPageTranslation(() => document.body, createTranslator(google), { keep: nameTexts(project, [company]) })

    await page.apply("en", "de")
    expect(sent()).toEqual([])
    expect([...document.querySelectorAll("p")].map((p) => p.textContent)).toEqual(["Owner: Demo Demo", "Company: Demo GmbH"])
  })

  it("names the menu on the /menu link 'ZUR KARTE'; a 'Zur Karte' link to a map is still the translator's", async () => {
    document.body.innerHTML =
      `<a id="cta" href="/menu">ZUR KARTE</a><a id="nav" href="/menu"><span>Speisekarte</span></a>` +
      `<a id="shop" href="/menu/gift-cards">Zur Karte</a><a id="map" href="#anfahrt">Zur Karte</a>`
    const page = createPageTranslation(() => document.body, createTranslator(google))
    const text = (id: string) => document.getElementById(id)!.textContent

    await page.apply("en", "de")
    expect([text("cta"), text("nav"), text("shop"), text("map")]).toEqual(["VIEW MENU", "Menu", "View menu", "Go to map"])
    expect(sent()).toEqual(["Zur Karte"])

    await page.apply("de", "de")
    expect([text("cta"), text("nav"), text("shop"), text("map")]).toEqual(["ZUR KARTE", "Speisekarte", "Zur Karte", "Zur Karte"])
  })

  it("labels the contact form's message field MESSAGE, not NEWS", async () => {
    document.body.innerHTML = `<form><label for="m">NACHRICHT</label><input id="m" placeholder="Nachricht"></form>`
    const page = createPageTranslation(() => document.body, createTranslator(google))

    await page.apply("en", "de")
    expect(sent()).toEqual([])
    expect(document.querySelector("label")!.textContent).toBe("MESSAGE")
    expect(document.querySelector("input")!.getAttribute("placeholder")).toBe("Message")
  })

  it("never sends text marked translate=\"no\" or with Google's notranslate class", async () => {
    document.body.innerHTML = `<p translate="no">Luigi Rossi</p><p class="notranslate"><b>Luigi</b></p><p>Hallo</p>`
    const page = createPageTranslation(() => document.body, createTranslator(google))

    await page.apply("en", "de")
    expect(sent()).toEqual(["Hallo"])
    expect(document.body.textContent).toBe("Luigi RossiLuigi[en] Hallo")
  })
})

describe("an English site on DE (SV.QF2.1)", () => {
  it("keeps the owner and the restaurant's name in header and footer, and never says the table is reserved", async () => {
    window.localStorage.setItem("site_language", "de")
    document.body.innerHTML =
      `<header><a href="/">${NAME}</a></header>` +
      `<main>${renderToStaticMarkup(createElement(LegalBlocks, { page: imprint("en", "Legal Notice", ["Company", "Owner"]) }))}` +
      `<div role="dialog"><h2>Your table is waiting</h2><p>Book now</p></div></main>` +
      `<footer><p>© 2026 ${NAME}</p></footer><div id="t"></div>`
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const { texts, target } = JSON.parse(String(init.body)) as { texts: string[]; target: string }
      return new Response(JSON.stringify({ translations: await google(texts, target) }))
    })
    vi.stubGlobal("fetch", fetchMock)
    const root = createRoot(document.getElementById("t")!)
    await act(async () => root.render(createElement(PageTranslation, { siteLanguage: "en", apiUrl: "https://api.test/api/projects/p", keep: nameTexts(project, [company]) })))

    await vi.waitFor(() => expect(document.querySelector("[role=dialog] p")!.textContent).toBe("[de] Book now"))
    expect(sent()).toEqual(["Legal Notice", "Book now"])
    expect(document.querySelector("header a")!.textContent).toBe(NAME)
    expect(document.querySelector("footer p")!.textContent).toBe(`© 2026 ${NAME}`)
    expect(rows()).toEqual([
      ["Unternehmen", "Demo GmbH"],
      ["Inhaber", "Demo Demo"],
    ])
    expect(document.querySelector("[role=dialog] h2")!.textContent).toBe("Ihr Tisch wartet auf Sie")
    root.unmount()
  })
})

describe("names and short labels (SV.QF2.1)", () => {
  it("takes the names of the restaurant, each location and the legal profile's legal name and owner, and nothing empty", () => {
    expect(nameTexts(project, [company, { name: "Trattoria Bella Mitte", business_profile: { legal_name: " ", owner: null } }, { name: "", business_profile: null }])).toEqual([
      NAME,
      "Demo GmbH",
      "Demo Demo",
      "Trattoria Bella Mitte",
    ])
    expect(nameTexts(null, [])).toEqual([])
  })

  it("translates a short label as a whole text, in the original's case and with its trailing ':' or '*', between German and English only", () => {
    expect(labelTranslation("Inhaber:", "de", "en")).toBe("Owner:")
    expect(labelTranslation("NACHRICHT *", "de", "en")).toBe("MESSAGE *")
    expect(labelTranslation("nachricht", "de", "en")).toBe("message")
    expect(labelTranslation("Unternehmen", "de", "en")).toBe("Company")
    expect(labelTranslation("Your table is waiting", "en", "de")).toBe("Ihr Tisch wartet auf Sie")
    expect(labelTranslation("Owner", "en", "de")).toBe("Inhaber")
    // "Karte" is the menu only on a link to /menu; elsewhere it may be a map, and the translator decides.
    expect(labelTranslation("Zur Karte", "de", "en")).toBeNull()
    expect(labelTranslation("Zur Karte", "de", "en", { menuLink: true })).toBe("View menu")
    expect(labelTranslation("Menu", "en", "de")).toBeNull()
    expect(labelTranslation("Menu", "en", "de", { menuLink: true })).toBe("Speisekarte")
    for (const [text, from, target] of [["Ihre Nachricht", "de", "en"], ["Nachrichten", "de", "en"], ["Nachricht", "fr", "en"], ["Nachricht", "de", "de"]] as const)
      expect(labelTranslation(text, from, target), text).toBeNull()
  })

  it("marks the restaurant's name in the template's header and footer, and the root layout keeps every name", () => {
    expect(read("components/site/site-header.tsx")).toMatch(/<Link href="\/" translate="no">\s*\{project\?\.name\}/)
    expect(read("components/site/site-footer.tsx")).toContain('<span translate="no">© {new Date().getFullYear()} {project?.name}</span>')
    expect(read("app/layout.tsx")).toContain("<PageTranslation keep={[...addressTexts(companies ?? []), ...nameTexts(project, companies ?? [])]} />")
  })
})
