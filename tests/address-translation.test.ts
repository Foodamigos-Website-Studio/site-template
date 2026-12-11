// @vitest-environment jsdom
// SV.QF1.3 (Q&A on dev, website 20): a German site's footer read "Teststraße 1"; EN on the switch showed "Test Street 1",
// even after a reload. An address stays exactly as stored in every language: the <address> element is never sent, and
// the restaurant's address texts (street, postcode and city) are kept wherever v0 renders them.
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PageTranslation } from "@/components/site/page-translation"
import { addressTexts, createPageTranslation, createTranslator } from "@/lib/translation"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const fakeTranslate = vi.fn(async (texts: string[], target: string) => texts.map((text) => `[${target}] ${text}`))
const sent = () => fakeTranslate.mock.calls.flatMap(([texts]) => texts)
const company = { address: "Teststraße 1", zip_code: "10115", city: "Berlin" }

beforeEach(() => {
  fakeTranslate.mockClear()
})
afterEach(() => {
  document.body.innerHTML = ""
  window.localStorage.clear()
  vi.unstubAllGlobals()
})

describe("an address stays as stored in English (SV.QF1.3)", () => {
  it("never sends the location page's <address> block and keeps it on EN and back on DE", async () => {
    // The markup of app/location-and-hours/page.tsx for one location.
    document.body.innerHTML = renderToStaticMarkup(
      createElement(
        "article",
        null,
        createElement("h2", null, "Trattoria Bella"),
        createElement("address", null, "Teststraße 1, 10115 Berlin", createElement("br"), createElement("a", { href: "tel:+49301234567" }, "+49 30 1234567")),
      ),
    )
    const page = createPageTranslation(() => document.body, createTranslator(fakeTranslate))

    await page.apply("en", "de")
    expect(sent()).not.toContain("Teststraße 1, 10115 Berlin")
    expect(document.querySelector("address")!.textContent).toBe("Teststraße 1, 10115 Berlin+49 30 1234567")
    await page.apply("de", "de")
    expect(document.querySelector("address")!.textContent).toBe("Teststraße 1, 10115 Berlin+49 30 1234567")
  })

  it("keeps the restaurant's address in a footer v0 wrote without any mark, alone or inside a sentence", async () => {
    // A generated footer: the street, postcode and city as React renders {company.address} and friends, and a label.
    document.body.innerHTML =
      `<footer><p>Teststraße 1</p><p>10115 Berlin</p><p>Teststraße 1, 10115 Berlin</p>` +
      `<p><span>Teststraße 1</span><span>, </span><span>10115</span> <span>Berlin</span></p>` +
      `<p>Besuche uns in der Teststraße 1 in Berlin</p><p>Öffnungszeiten</p></footer>`
    const page = createPageTranslation(() => document.body, createTranslator(fakeTranslate), { keep: addressTexts([company]) })
    const ps = () => [...document.querySelectorAll("footer p")].map((p) => p.textContent)

    await page.apply("en", "de")
    for (const text of sent()) expect(text).not.toMatch(/Teststraße|10115/)
    expect(ps()).toEqual([
      "Teststraße 1",
      "10115 Berlin",
      "Teststraße 1, 10115 Berlin",
      "Teststraße 1, 10115 Berlin",
      "[en] Besuche uns in der Teststraße 1 [en] in Berlin",
      "[en] Öffnungszeiten",
    ])

    await page.apply("de", "de")
    expect(ps()).toEqual(["Teststraße 1", "10115 Berlin", "Teststraße 1, 10115 Berlin", "Teststraße 1, 10115 Berlin", "Besuche uns in der Teststraße 1 in Berlin", "Öffnungszeiten"])
  })

  it("takes the street, postcode with city, city and full address of every location, and nothing empty", () => {
    expect(addressTexts([company, { address: null, zip_code: null, city: "" }])).toEqual(["Teststraße 1, 10115 Berlin", "Teststraße 1", "10115 Berlin", "Berlin"])
  })

  it("keeps the address after a reload in English, as the root layout mounts the translator", async () => {
    window.localStorage.setItem("site_language", "en")
    document.body.innerHTML = `<main><p>Willkommen</p></main><footer><p>Teststraße 1</p><p>10115 Berlin</p></footer><div id="t"></div>`
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const { texts, target } = JSON.parse(String(init.body)) as { texts: string[]; target: string }
      return new Response(JSON.stringify({ translations: texts.map((text) => (text === "Teststraße 1" ? "Test Street 1" : `[${target}] ${text}`)) }))
    })
    vi.stubGlobal("fetch", fetchMock)
    const root = createRoot(document.getElementById("t")!)
    await act(async () => root.render(createElement(PageTranslation, { siteLanguage: "de", apiUrl: "https://api.test/api/projects/p", keep: addressTexts([company]) })))

    await vi.waitFor(() => expect(document.querySelector("main p")!.textContent).toBe("[en] Willkommen"))
    expect(fetchMock.mock.calls.flatMap(([, init]) => (JSON.parse(String(init.body)) as { texts: string[] }).texts)).toEqual(["Willkommen"])
    expect([...document.querySelectorAll("footer p")].map((p) => p.textContent)).toEqual(["Teststraße 1", "10115 Berlin"])
    root.unmount()
  })
})
