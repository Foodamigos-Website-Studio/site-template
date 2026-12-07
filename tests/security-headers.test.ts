import { describe, expect, it } from "vitest"
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match"

import nextConfig from "../next.config.mjs"

// The headers a path gets, resolved as Next does: every matching entry applies and a later one wins for the same key.
async function headersFor(pathname: string): Promise<Record<string, string>> {
  const entries = (await nextConfig.headers?.()) ?? []
  const result: Record<string, string> = {}
  for (const entry of entries) {
    if (getPathMatch(entry.source)(pathname) === false) continue
    for (const { key, value } of entry.headers) result[key] = value
  }
  return result
}

describe("security headers", () => {
  it.each(["/menu", "/menu/", "/menu/checkout", "/menu/de/products/42"])(
    "lets the embedded shop on %s use geolocation from the site's own origin",
    async (pathname) => {
      expect((await headersFor(pathname))["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=(self)")
    },
  )

  it.each(["/", "/impressum", "/location-and-hours", "/reservations", "/menus", "/our-menu"])(
    "keeps geolocation denied on %s",
    async (pathname) => {
      expect((await headersFor(pathname))["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=()")
    },
  )

  it("keeps the other security headers on /menu", async () => {
    expect(await headersFor("/menu/checkout")).toMatchObject({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=63072000",
    })
  })
})
