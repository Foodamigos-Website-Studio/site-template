// The DE/EN switch (F-WT): visitors read the site in its own language or the other of German and English. The server
// HTML stays in the site's language (search engines see that); the browser translates the visible text in place
// through the site API's POST /translations (Google behind a shared cache and a daily budget). No /en paths: the
// choice lives in localStorage and a cookie, which /menu passes on to the shop (proxy.ts). In v0's preview /menu never
// sees the cookie (its preview proxy drops the Cookie header; a third-party iframe may block it), so /menu links also
// carry the choice as ?lng= (WT.QF0.5, <PageTranslation />).

import { fullAddress } from "./hours"
import type { BusinessProfile, Company, Project } from "./studio-api"

export const LANGUAGE_STORAGE_KEY = "site_language"
export const LANGUAGE_COOKIE = "site_language"
export const LANGUAGE_CHANGE_EVENT = "site-language-change"

export type SwitchLanguage = "de" | "en"

/** The switch's two languages: the site's own and the other of German and English (an English site offers DE). */
export function switchLanguages(siteLanguage: string): [string, SwitchLanguage] {
  return [siteLanguage, siteLanguage === "en" ? "de" : "en"]
}

/** The visitor's stored choice when it is one of the switch's languages, else the site's language. */
export function chosenLanguage(stored: string | null | undefined, siteLanguage: string): string {
  return stored && switchLanguages(siteLanguage).includes(stored) ? stored : siteLanguage
}

/** The language /menu opens the shop in: a valid (de or en) ?lng= on the request, else the cookie's, else the site's. */
export function menuLanguage(choice: { query?: string | null; cookie?: string | null }, siteLanguage: string): string {
  for (const value of [choice.query, choice.cookie]) if (value === "de" || value === "en") return value
  return siteLanguage
}

/**
 * A link to /menu or /menu/… on this site with the visitor's choice added as ?lng= (WT.QF0.5); null for any other
 * link, a /menu link that carries a lng already, or no choice. The link's query and hash stay as they are.
 */
export function menuLinkWithLanguage(href: string, pageUrl: string, choice: string | null): string | null {
  if (!choice) return null
  const url = menuUrl(href, pageUrl)
  if (!url || /(?:^\?|&)lng=/.test(url.search)) return null
  return `${url.pathname}${url.search}${url.search ? "&" : "?"}lng=${encodeURIComponent(choice)}${url.hash}`
}

/** The link's URL when it goes to /menu or /menu/… on this site (the online shop), else null. */
function menuUrl(href: string, pageUrl: string): URL | null {
  try {
    const url = new URL(href, pageUrl)
    return url.origin === new URL(pageUrl).origin && (url.pathname === "/menu" || url.pathname.startsWith("/menu/")) ? url : null
  } catch {
    return null
  }
}

/** The cookie that carries the choice to /menu, for a year. */
export function languageCookie(language: string): string {
  return `${LANGUAGE_COOKIE}=${language}; Path=/; Max-Age=31536000; SameSite=Lax`
}

// --- Translating texts -------------------------------------------------------------------------------------------

const MAX_TEXTS = 128
const MAX_CHARACTERS = 30_000

type TranslateBatch = (texts: string[], target: SwitchLanguage) => Promise<(string | null)[]>

/** POST /translations of the site API; any failure leaves the texts as they are. */
export function siteApiTranslate(baseUrl: string, fetchImpl: typeof fetch = fetch): TranslateBatch {
  return async (texts, target) => {
    try {
      const response = await fetchImpl(`${baseUrl}/translations`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ texts, target }),
      })
      if (!response.ok) return texts.map(() => null)
      const json = (await response.json()) as { translations?: (string | null)[]; data?: { translations?: (string | null)[] } }
      const translations = json.translations ?? json.data?.translations
      return Array.isArray(translations) && translations.length === texts.length ? translations : texts.map(() => null)
    } catch {
      return texts.map(() => null)
    }
  }
}

/**
 * Translates texts once per language and page load: each text is asked for once (repeats share the answer), in as
 * few requests as the API allows (128 texts, 30,000 characters). A text the API could not translate stays as it is.
 */
export function createTranslator(translateBatch: TranslateBatch) {
  const cache = new Map<string, Promise<string>>()
  return async function translate(texts: readonly string[], target: SwitchLanguage): Promise<string[]> {
    const missing = [...new Set(texts)].filter((text) => !cache.has(`${target}\u0000${text}`))
    for (const batch of batches(missing)) {
      const answer = translateBatch(batch, target)
      batch.forEach((text, index) => cache.set(`${target}\u0000${text}`, answer.then((translations) => translations[index] ?? text)))
    }
    return Promise.all(texts.map((text) => cache.get(`${target}\u0000${text}`)!))
  }
}

function batches(texts: readonly string[]): string[][] {
  const result: string[][] = []
  let current: string[] = []
  let characters = 0
  for (const text of texts) {
    if (current.length > 0 && (current.length >= MAX_TEXTS || characters + text.length > MAX_CHARACTERS)) {
      result.push(current)
      current = []
      characters = 0
    }
    current.push(text)
    characters += text.length
  }
  if (current.length > 0) result.push(current)
  return result
}

// --- Text that is never translated (SV.QF0.2) -------------------------------------------------------------------

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u
const URL_TEXT = /^(?:https?:\/\/|www\.)\S+$/iu
/** One token of capitals and digits with at least one of each, like a promo code (SV1SOMMER10, SOMMER10). */
const CODE = /^(?=.*\p{Lu})(?=.*\d)[\p{Lu}\d_-]{4,}$/u

/**
 * True for a text the translator must never get (SV.QF0.2): no letter at all (numbers, years, prices, times, phone
 * numbers, symbols, punctuation such as "©", "2026", ":", "+49 30 123456", "12,50 €"), an email, a URL, or a code-like
 * token. Google could turn the code SV1SOMMER10 into SV1SUMMER10, a code that does not exist. Anything with words is
 * translated; mark fixed text inside words (a code in a sentence, a name) translate="no" or data-no-translate.
 */
export function fixedText(text: string): boolean {
  const value = text.trim()
  return !/\p{L}/u.test(value) || EMAIL.test(value) || URL_TEXT.test(value) || CODE.test(value)
}

// --- The restaurant's addresses and names (SV.QF1.3, SV.QF2.1) --------------------------------------------------

/**
 * The address texts the translator must never get, from the site API's locations: each location's full address, street,
 * postcode with city, and city ("Teststraße 1, 10115 Berlin", "Teststraße 1", "10115 Berlin", "Berlin"). Google turned
 * "Teststraße 1" into "Test Street 1"; an address stays exactly as stored, wherever v0 renders it.
 */
export function addressTexts(companies: readonly Pick<Company, "address" | "zip_code" | "city">[]): string[] {
  const texts = companies.flatMap((company) => [fullAddress(company), company.address, [company.zip_code, company.city].filter(Boolean).join(" "), company.city])
  return [...new Set(texts.map((text) => text?.trim() ?? "").filter((text) => text !== ""))]
}

/**
 * The names the translator must never get, from the site API: the restaurant's (the project's and each location's) and
 * each location's legal name and owner from its legal profile. Sent on its own, without context, Google turned the
 * restaurant "FoodAmigos Studio V2 DEV Test" into "FoodAmigos Studio V2 Entwicklertest" and the imprint's owner
 * "Demo Demo" into "Hide Hide"; a name stays exactly as stored, wherever v0 renders it.
 */
export function nameTexts(
  project: Pick<Project, "name"> | null | undefined,
  companies: readonly (Pick<Company, "name"> & { business_profile: Pick<BusinessProfile, "legal_name" | "owner"> | null })[],
): string[] {
  const texts = [project?.name, ...companies.flatMap((company) => [company.name, company.business_profile?.legal_name, company.business_profile?.owner])]
  return [...new Set(texts.map((text) => text?.trim() ?? "").filter((text) => text !== ""))]
}

type Part = { text: string; send: boolean }

/**
 * A text cut into what is sent and what stays: a text that is one of `keep` stays whole; a kept text with a digit or of
 * more than one word (street and number, postcode and city, the full address, a name like "Trattoria Bella") also stays
 * inside a longer one ("Besuche uns in der Teststraße 1" sends only "Besuche uns in der "); a kept single word (a city,
 * a one-word name) stays only as a whole text, so "Pizza wie in Neapel" is still translated as one sentence. Fixed text
 * (numbers, symbols, codes) is never sent.
 */
function parts(text: string, keep: readonly string[]): Part[] {
  if (keep.includes(text.trim())) return [{ text, send: false }]
  const inside = keep.filter((value) => /[\d\s]/.test(value)).sort((a, b) => b.length - a.length)
  if (inside.length === 0) return [{ text, send: !fixedText(text) }]
  const pattern = new RegExp(`(?<![\\p{L}\\d])(${inside.map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\d])`, "u")
  return text
    .split(pattern)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, send: !inside.includes(part) && !fixedText(part) }))
}

/** `translation` with the whitespace around `text`, so a translated text keeps its place between words and elements. */
function withSpace(text: string, translation: string): string {
  const [, lead, , trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? ["", "", text, ""]
  return `${lead}${translation}${trail}`
}

// --- Short labels (SV.QF2.1) ------------------------------------------------------------------------------------

/**
 * Short labels with the meaning they have on a restaurant's site, both ways; the first text of the other language is
 * the translation. Sent on its own, without context, Google turned the /menu link "Zur Karte" into "Go to map", the
 * contact form's "Nachricht" into "News", the imprint's "Unternehmen" into "Pursue" and "Inhaber" into "owner", and the
 * popup "Your table is waiting" into "Ihr Tisch ist reserviert", which promises a booking. `menuLink`: only on a link to
 * /menu, where "Karte" is the menu (elsewhere it may be a map).
 */
const LABELS: readonly { de: readonly string[]; en: readonly string[]; menuLink?: true }[] = [
  { de: ["Zur Speisekarte", "Zur Karte"], en: ["View menu", "To the menu"], menuLink: true },
  { de: ["Speisekarte", "Karte"], en: ["Menu"], menuLink: true },
  { de: ["Nachricht"], en: ["Message"] },
  { de: ["Unternehmen"], en: ["Company"] },
  { de: ["Inhaber"], en: ["Owner"] },
  { de: ["Ihr Tisch wartet auf Sie", "Ihr Tisch wartet"], en: ["Your table is waiting"] },
]

/**
 * The fixed translation of a short label (LABELS) from the site's language into `target`, whole text only, matched
 * whatever its case, written in the original's case (ZUR KARTE becomes VIEW MENU) with its trailing ":", "." or "*";
 * null for any other text, which the translator gets.
 */
export function labelTranslation(text: string, from: string, target: string, { menuLink = false }: { menuLink?: boolean } = {}): string | null {
  if ((from !== "de" && from !== "en") || (target !== "de" && target !== "en") || from === target) return null
  const [, words = "", end = ""] = text.trim().match(/^([\s\S]*?)([\s:.!*]*)$/u) ?? []
  const key = words.replace(/\s+/g, " ").toLowerCase()
  const label = LABELS.find((entry) => (menuLink || !entry.menuLink) && entry[from].some((value) => value.toLowerCase() === key))
  if (!label) return null
  const translation = label[target][0]!
  if (words === words.toUpperCase() && words !== words.toLowerCase()) return `${translation.toUpperCase()}${end}`
  return `${words === words.toLowerCase() ? translation.toLowerCase() : translation}${end}`
}

// --- The page ------------------------------------------------------------------------------------------------------

// ADDRESS (SV.QF1.3): an address stays exactly as stored in every language.
const SKIPPED = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "SVG", "TEMPLATE", "IFRAME", "ADDRESS"])
const ATTRIBUTES = ["placeholder", "alt", "title", "aria-label"] as const

type Original = { text: Map<Text, string>; attributes: Map<Element, Map<string, string>> }

/**
 * What the page showed in the site's language, so switching back restores it exactly. The page keeps changing after a
 * translation (React rewrites text and attributes in place: opening state, counters, form hints), so the last value
 * written to each text and attribute is kept too: a value that differs from it was written by the page, and becomes
 * that node's new original (WT.2 review). `keep`: texts never sent, like the restaurant's addresses and names
 * (addressTexts, nameTexts).
 */
export function createPageTranslation(
  root: () => Element | null,
  translate: (texts: readonly string[], target: SwitchLanguage) => Promise<string[]>,
  options: { keep?: readonly string[] | (() => readonly string[]) } = {},
) {
  const keep = (): readonly string[] => (typeof options.keep === "function" ? options.keep() : (options.keep ?? []))
  const original: Original = { text: new Map(), attributes: new Map() }
  const written = { text: new Map<Text, string>(), attributes: new Map<Element, Map<string, string>>() }
  let run = 0

  const excluded = (element: Element | null): boolean => {
    for (let node = element; node; node = node.parentElement) {
      if (SKIPPED.has(node.tagName.toUpperCase()) || node.hasAttribute("data-no-translate") || node.getAttribute("translate") === "no") return true
      if (node.classList.contains("notranslate")) return true // Google's own mark (SV.QF2.1)
    }
    return false
  }
  /** True inside a link to /menu (a short label like "Karte" there is the menu). */
  const inMenuLink = (element: Element | null): boolean => {
    const link = element?.closest("a[href]")
    return !!link && menuUrl(link.getAttribute("href")!, link.ownerDocument.baseURI) !== null
  }

  const writeText = (node: Text, value: string) => {
    written.text.set(node, value)
    if (node.data !== value) node.data = value
  }
  const writeAttribute = (el: Element, name: string, value: string) => {
    const saved = written.attributes.get(el) ?? new Map<string, string>()
    saved.set(name, value)
    written.attributes.set(el, saved)
    if (el.getAttribute(name) !== value) el.setAttribute(name, value)
  }

  /** Remembers every visible text and translatable attribute in the site's language: new ones, and ones the page changed. */
  const collect = (element: Element) => {
    const walker = element.ownerDocument.createTreeWalker(element, 4 /* NodeFilter.SHOW_TEXT */)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node as Text
      if (excluded(text.parentElement)) continue
      if (text.data.trim() === "") {
        // The page emptied a text it had: forget it, so switching back never puts the old text back.
        if (original.text.has(text) && text.data !== written.text.get(text)) {
          original.text.delete(text)
          written.text.delete(text)
        }
        continue
      }
      const expected = written.text.get(text) ?? original.text.get(text)
      if (expected === undefined || text.data !== expected) {
        original.text.set(text, text.data)
        written.text.delete(text)
      }
    }
    for (const el of [element, ...element.querySelectorAll("*")]) {
      if (excluded(el)) continue
      for (const name of ATTRIBUTES) {
        const value = el.getAttribute(name)
        if (!value?.trim()) {
          // The page removed or emptied an attribute it had: forget it, so switching back never sets it again.
          if (original.attributes.get(el)?.has(name) && value !== written.attributes.get(el)?.get(name)) {
            original.attributes.get(el)!.delete(name)
            written.attributes.get(el)?.delete(name)
          }
          continue
        }
        const saved = original.attributes.get(el) ?? new Map<string, string>()
        const expected = written.attributes.get(el)?.get(name) ?? saved.get(name)
        if (expected === undefined || value !== expected) {
          saved.set(name, value)
          written.attributes.get(el)?.delete(name)
        }
        original.attributes.set(el, saved)
      }
    }
  }

  /** True when a mutation only shows what this translation wrote itself (so it is no change of the page). */
  function isOwnWrite(record: { type: string; target: Node; attributeName?: string | null }): boolean {
    if (record.type === "characterData") return written.text.get(record.target as Text) === (record.target as Text).data
    if (record.type === "attributes" && record.attributeName) {
      const el = record.target as Element
      return written.attributes.get(el)?.get(record.attributeName) === el.getAttribute(record.attributeName)
    }
    return false
  }

  /** Shows the page in `language`: the originals for the site's language, translations for the other one. */
  async function apply(language: string, siteLanguage: string): Promise<void> {
    const element = root()
    if (!element) return
    const current = ++run
    element.ownerDocument.documentElement.lang = language
    collect(element)
    for (const [node] of original.text) if (!node.isConnected) (original.text.delete(node), written.text.delete(node))
    for (const [el] of original.attributes) if (!el.isConnected) (original.attributes.delete(el), written.attributes.delete(el))

    if (language === siteLanguage || (language !== "de" && language !== "en")) {
      // Only what still shows this translation's own write goes back: anything else is the page's current content.
      for (const [node, text] of original.text) if (node.data === (written.text.get(node) ?? text)) writeText(node, text)
      for (const [el, saved] of original.attributes) {
        for (const [name, value] of saved) if (el.getAttribute(name) === (written.attributes.get(el)?.get(name) ?? value)) writeAttribute(el, name, value)
      }
      return
    }

    // Fixed text (codes, numbers, symbols, emails, phone numbers, URLs) is never sent and stays as it is (SV.QF0.2),
    // nor are the restaurant's addresses and names, alone or inside a text (SV.QF1.3, SV.QF2.1).
    const kept = keep()
    const textNodes = [...original.text].map(([node, text]) => ({ node, text, parts: parts(text, kept) })).filter(({ parts }) => parts.some((part) => part.send))
    const attributes = [...original.attributes]
      .flatMap(([el, saved]) => [...saved].map(([name, value]) => ({ el, name, value })))
      .filter(({ value }) => !fixedText(value) && !kept.includes(value.trim()))
    // A short label with a fixed translation is not sent either (SV.QF2.1): on its own, Google guesses its meaning.
    const texts = [
      ...textNodes.flatMap(({ node, parts }) => parts.filter((part) => part.send).map((part) => ({ text: part.text.trim(), element: node.parentElement }))),
      ...attributes.map(({ el, value }) => ({ text: value.trim(), element: el })),
    ].map(({ text, element }) => ({ text, label: labelTranslation(text, siteLanguage, language, { menuLink: inMenuLink(element) }) }))
    const answers = await translate(texts.filter(({ label }) => label === null).map(({ text }) => text), language)
    if (current !== run) return // a newer switch or page change won

    let answer = 0
    const translated = texts.map(({ label }) => label ?? answers[answer++]!)
    let index = 0
    for (const { node, text, parts } of textNodes) {
      const value = parts.map((part) => (part.send ? withSpace(part.text, translated[index++]!) : part.text)).join("")
      // The page changed this text while it was being translated: leave it, the next pass translates the new one.
      if (node.data !== (written.text.get(node) ?? text)) continue
      writeText(node, value)
    }
    for (const { el, name, value } of attributes) {
      const translation = translated[index++]!
      if (el.getAttribute(name) !== (written.attributes.get(el)?.get(name) ?? value)) continue
      writeAttribute(el, name, translation)
    }
  }

  return { apply, isOwnWrite }
}

/** The attributes the page translation translates (for a MutationObserver's attributeFilter). */
export const TRANSLATED_ATTRIBUTES: readonly string[] = ATTRIBUTES
