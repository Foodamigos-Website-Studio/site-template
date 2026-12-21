"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"

import { buttonClass } from "@/components/ui/button-link"

type Item = { label: string; href: string }

export function MobileMenu({ items, reserveHref, children }: { items: Item[]; reserveHref: string | null; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Menü schließen" : "Menü öffnen"}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 cursor-pointer flex-col items-center justify-center gap-[5px] rounded-lg border-2 border-foreground transition-colors duration-200 hover:border-primary"
      >
        <span className={`h-0.5 w-5 bg-foreground transition-transform duration-200 ${open ? "translate-y-[7px] rotate-45" : ""}`} />
        <span className={`h-0.5 w-5 bg-foreground transition-opacity duration-200 ${open ? "opacity-0" : ""}`} />
        <span className={`h-0.5 w-5 bg-foreground transition-transform duration-200 ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
      </button>

      {open ? (
        <div id="mobile-menu" className="fixed inset-x-0 top-16 bottom-0 z-50 overflow-y-auto bg-primary px-5 py-8 text-background md:top-20">
          <nav aria-label="Mobile Navigation" className="flex flex-col">
            {items.map((item) => (
              <a key={item.label} href={item.href} className="border-b border-background/30 py-4 font-display text-4xl font-extrabold">
                {item.label}
              </a>
            ))}
          </nav>
          {reserveHref ? (
            <a href={reserveHref} className={buttonClass("inverted", "lg", "mt-8 w-full")}>
              Tisch reservieren
            </a>
          ) : null}
          <div className="mt-8 flex items-center gap-4 [&_a]:text-background [&_button]:text-background">{children}</div>
        </div>
      ) : null}
    </div>
  )
}
