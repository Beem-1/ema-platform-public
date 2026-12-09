import type { NextConfig } from "next";

// Security headers for every response. The Content-Security-Policy is set
// per request in src/proxy.ts, because it carries a fresh nonce.
const securityHeaders = [
  // This host only: an institution may serve the dashboard on a domain whose
  // other subdomains are not ours to force to HTTPS. Add includeSubDomains
  // (and preload) only when the whole domain is HTTPS-only.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
