import { NextResponse } from "next/server"

import { PROJECT_UUID, STUDIO_API_URL } from "@/lib/config"

// Same-origin proxy for the signup popup's settings: no CORS, same data (contract://site-api/vip).
export async function GET() {
  try {
    const response = await fetch(`${STUDIO_API_URL}/api/projects/${PROJECT_UUID}/shop/marketing-settings`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    })
    const body = await response.json().catch(() => null)
    return NextResponse.json(body ?? {}, { status: response.status })
  } catch {
    return NextResponse.json({ message: "unavailable" }, { status: 502 })
  }
}
