import { NextResponse } from "next/server"

import { PROJECT_UUID, STUDIO_API_URL } from "@/lib/config"

// Same-origin proxy for the signup popup's POST /shop/subscriptions (contract://site-api/vip).
export async function POST(request: Request) {
  const input = (await request.json().catch(() => null)) as { email?: string; first_name?: string } | null
  if (!input?.email) return NextResponse.json({ message: "E-Mail fehlt." }, { status: 422 })
  try {
    const response = await fetch(`${STUDIO_API_URL}/api/projects/${PROJECT_UUID}/shop/subscriptions`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "x-preferred-locale": request.headers.get("x-preferred-locale") ?? "de" },
      body: JSON.stringify({
        email: input.email,
        first_name: input.first_name || undefined,
        marketing_subscription_source: "storefront",
        marketing_subscription_type: "vip_members",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    })
    const body = await response.json().catch(() => ({}))
    return NextResponse.json(body, { status: response.status })
  } catch {
    return NextResponse.json({ message: "unavailable" }, { status: 502 })
  }
}
