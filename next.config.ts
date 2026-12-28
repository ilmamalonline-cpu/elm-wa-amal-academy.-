import type { NextConfig } from "next";

// Security headers. The CSP is written for what this app actually loads: its
// own scripts and styles, Supabase for auth and data, and nothing else. Zoom
// meetings are ordinary links, never embedded frames, so they need no entry.
// `unsafe-inline` on scripts is required by Next.js: it inlines its own
// bootstrap and flight payloads. Everything else is closed.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // Note: the old `eslint: { ignoreDuringBuilds }` option (and `next lint`)
  // were removed in Next.js 16 — `next build` no longer runs ESLint at all.
  // Run `npm run lint` yourself / in CI.
};

export default nextConfig;
