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
    // Blob uploads, and the menu photos of the dish pages (lib/tag-pages.ts MENU_IMAGE_HOSTS, kept in step by a test):
    // served through /_next/image, so guests' browsers never request them from a third party.
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "**.cloudinary.com" },
      { protocol: "https", hostname: "**.cloudfront.net" },
      { protocol: "https", hostname: "**.amazonaws.com" },
    ],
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
