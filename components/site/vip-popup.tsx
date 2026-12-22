"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"

import { PROJECT_UUID, STUDIO_API_URL } from "@/lib/config"

const BASE = `${STUDIO_API_URL}/api/projects/${PROJECT_UUID}/shop`
const SEEN_KEY = "vip-popup-seen"
const DELAY_MS = 8000

type Component = { discount: number; usage_threshold: number | null; max_discount: number | null }
type Settings = { discount_type: string; components: Component[] } | null

function money(value: number, currency: string) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency, maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value)
}

function discountText(settings: Settings, currency: string) {
  if (!settings || !settings.components?.length) return null
  const total = settings.components.reduce((sum, c) => sum + Number(c.discount || 0), 0)
  if (total <= 0) return null
  const percent = settings.discount_type === "percentage"
  const label = percent ? `${total} %` : money(total, currency)
  const threshold = settings.components.find((c) => c.usage_threshold)?.usage_threshold
  const cap = settings.components.find((c) => c.max_discount)?.max_discount
  const parts = [`${label} Rabatt`]
  if (threshold) parts.push(`ab ${money(Number(threshold), currency)} Bestellwert`)
  if (cap) parts.push(`maximal ${money(Number(cap), currency)}`)
  return parts.join(", ")
}

export function VipPopup({ currency = "EUR" }: { currency?: string }) {
  const [settings, setSettings] = useState<Settings>(null)
  const [available, setAvailable] = useState(false)
  const [open, setOpen] = useState(false)
  const [hideButton, setHideButton] = useState(false)
  const [email, setEmail] = useState("")
  const [firstName, setFirstName] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`${BASE}/marketing-settings`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json: { data?: { settings: Settings } }) => {
        if (cancelled) return
        setSettings(json.data?.settings ?? null)
        setAvailable(true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!available) return
    let seen = false
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1"
    } catch {}
    if (seen) return
    const timer = window.setTimeout(() => {
      setOpen(true)
      try {
        localStorage.setItem(SEEN_KEY, "1")
      } catch {}
    }, DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [available])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  // On phones the floating button never covers a form: hide it while another form is on screen.
  useEffect(() => {
    const visible = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      setHideButton(visible.size > 0)
    })
    const watch = () => {
      document.querySelectorAll('form[data-slot="studio-form"]').forEach((form) => observer.observe(form))
    }
    watch()
    const mutation = new MutationObserver(watch)
    mutation.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutation.disconnect()
    }
  }, [])

  const close = useCallback(() => setOpen(false), [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setStatus("sending")
    setError(null)
    try {
      const response = await fetch(`${BASE}/subscriptions`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "x-preferred-locale": "de" },
        body: JSON.stringify({
          email,
          first_name: firstName || undefined,
          marketing_subscription_source: "storefront",
          marketing_subscription_type: "vip_members",
        }),
      })
      if (response.ok) {
        setStatus("done")
        return
      }
      const body = (await response.json().catch(() => null)) as { message?: string } | null
      if (response.status === 429) setError("Bitte versuche es in einer Minute noch einmal.")
      else if (response.status === 502) setError("Das hat gerade nicht geklappt. Bitte versuche es später noch einmal.")
      else setError(body?.message ?? "Bitte prüfe deine E-Mail-Adresse.")
      setStatus("idle")
    } catch {
      setError("Das hat gerade nicht geklappt. Bitte versuche es später noch einmal.")
      setStatus("idle")
    }
  }

  if (!available) return null
  const offer = discountText(settings, currency)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Für den Newsletter anmelden"
        className={`fixed right-4 bottom-[88px] z-40 cursor-pointer rounded-lg border-2 border-primary bg-primary px-4 py-3 text-sm font-bold text-background shadow-lg transition-all duration-200 hover:-translate-y-0.5 md:right-6 md:bottom-6 ${hideButton ? "max-md:pointer-events-none max-md:translate-y-4 max-md:opacity-0" : ""}`}
      >
        {offer ? "Rabatt sichern" : "Newsletter"}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 md:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="vip-title" className="relative w-full max-w-md rounded-lg border-2 border-foreground bg-background p-6 shadow-2xl md:p-8">
            <button type="button" onClick={close} aria-label="Schließen" className="absolute top-3 right-3 flex size-10 cursor-pointer items-center justify-center rounded-lg text-2xl leading-none transition-colors hover:text-primary">
              ×
            </button>
            {status === "done" ? (
              <div>
                <h2 id="vip-title" className="text-3xl font-extrabold">Danke, du bist dabei!</h2>
                <p className="mt-3 text-muted">Wir haben dich eingetragen. Schau in dein Postfach.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-3">
                <h2 id="vip-title" className="pr-8 text-3xl font-extrabold">{offer ? "Werde VIP bei Wen Cheng" : "Bleib auf dem Laufenden"}</h2>
                <p className="text-muted">
                  {offer
                    ? `Melde dich mit deiner E-Mail an und sichere dir ${offer} auf deine nächste Bestellung.`
                    : "Melde dich für unseren Newsletter an und erfahre als Erste:r von neuen Gerichten und Aktionen."}
                </p>
                <label className="flex flex-col gap-1.5 font-semibold">
                  Vorname
                  <input value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" className="rounded-lg border-2 border-line px-4 py-3 font-normal focus:border-primary focus:outline-none" />
                </label>
                <label className="flex flex-col gap-1.5 font-semibold">
                  E-Mail
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="rounded-lg border-2 border-line px-4 py-3 font-normal focus:border-primary focus:outline-none" />
                </label>
                {error ? <p role="alert" className="text-sm font-semibold text-primary">{error}</p> : null}
                <button type="submit" disabled={status === "sending"} className="cursor-pointer rounded-lg border-2 border-primary bg-primary px-6 py-3 font-bold text-background transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60">
                  {status === "sending" ? "Wird gesendet …" : offer ? "Rabatt sichern" : "Anmelden"}
                </button>
                <p className="text-xs text-muted">
                  Durch die Übermittlung dieser Informationen stimmst du dem Erhalt von E-Mails zu. Du kannst dich jederzeit abmelden. Mehr in unserer{" "}
                  <a href="/datenschutzerklaerung" className="font-semibold text-primary underline">
                    Datenschutzerklärung
                  </a>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
