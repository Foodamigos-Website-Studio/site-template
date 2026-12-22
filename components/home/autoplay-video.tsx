"use client"

import { useEffect, useRef } from "react"

/** A silent looping clip: plays while it is on screen, pauses off screen (saves data), stays still for reduced motion. */
export function AutoplayVideo({ src, label, className }: { src: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    video.muted = true
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void video.play().catch(() => {})
        else video.pause()
      },
      { threshold: 0.25 },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  return <video ref={ref} src={src} aria-label={label} muted loop playsInline autoPlay preload="metadata" className={className} />
}
