"use client"

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

// Content is visible by default (also without JavaScript or when the preview frame never reports scrolling).
// The fade-in only arms after hydration, and a timer always shows the content at the latest after 1.5 s.
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [armed, setArmed] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const vh = window.innerHeight || document.documentElement.clientHeight || 0
    if (typeof IntersectionObserver === "undefined" || (vh > 0 && rect.top < vh) || vh === 0) {
      setVisible(true)
      return
    }
    setArmed(true)
    const timer = window.setTimeout(() => setVisible(true), 1500 + delay)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    )
    observer.observe(node)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [delay])

  return (
    <div
      ref={ref}
      data-armed={armed}
      data-visible={visible}
      className={`reveal ${className}`}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  )
}
