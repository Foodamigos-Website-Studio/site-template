import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

import { GET } from "@/app/.well-known/apple-developer-merchantid-domain-association/route"

describe("Apple Pay domain-association file", () => {
  it("is served byte for byte as Adyen publishes it", async () => {
    const response = GET()
    const body = Buffer.from(await response.arrayBuffer())

    expect(response.headers.get("content-type")).toBe("text/plain")
    expect(createHash("sha256").update(body).digest("hex")).toBe(
      "8939b5589a03bdbd9ea38686f90ef45e226f39eac61e131e2c325fbf1a95dcd6",
    )
  })

  it("has no public copy, which would shadow the route", () => {
    expect(existsSync(fileURLToPath(new URL("../public/.well-known", import.meta.url)))).toBe(false)
  })
})
