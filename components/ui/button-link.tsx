import Link from "next/link"
import type { ReactNode } from "react"

type Variant = "primary" | "outline" | "dark" | "inverted" | "ghost-inverted"
type Size = "md" | "lg" | "sm"

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-background border-primary hover:shadow-[0_10px_24px_-8px_var(--color-primary)]",
  outline: "bg-transparent text-secondary border-secondary hover:bg-secondary hover:text-background",
  dark: "bg-secondary text-background border-secondary hover:shadow-[0_10px_24px_-8px_var(--color-secondary)]",
  inverted: "bg-background text-primary border-background hover:shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)]",
  "ghost-inverted": "bg-transparent text-background border-background hover:bg-background hover:text-primary",
}

const SIZES: Record<Size, string> = {
  sm: "px-4 py-2 text-[0.9375rem]",
  md: "px-6 py-3 text-base",
  lg: "px-9 py-4 text-lg",
}

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `inline-flex items-center justify-center gap-2 rounded-lg border-2 font-bold leading-none whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`.trim()
}

export function ButtonLink({
  href,
  children,
  variant,
  size,
  className,
}: {
  href: string
  children: ReactNode
  variant?: Variant
  size?: Size
  className?: string
}) {
  const classes = buttonClass(variant, size, className)
  // /menu is the online shop's embedded checkout: always a full navigation.
  if (href.startsWith("/menu")) {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    )
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  )
}
