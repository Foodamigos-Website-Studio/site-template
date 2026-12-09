const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
]

// The online shop is embedded under /menu (proxy.ts, lib/menu-route.ts) and its "use current location" button calls
// navigator.geolocation, so only there may the site's own origin use geolocation. Next applies every matching entry
// and the later one wins for the same key, so this must stay after the global entry.
const menuPermissionsPolicy = [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" }]

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/menu", headers: menuPermissionsPolicy },
      { source: "/menu/:path*", headers: menuPermissionsPolicy },
    ]
  },
}

export default nextConfig
