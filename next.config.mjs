/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

// Replit (and any other reverse proxy) serves the app on its own hostname, so
// Next.js has to accept Server Action requests that arrive with that Origin.
const proxyHosts = ["*.replit.dev", "*.replit.app", "*.repl.co"];

const nextConfig = {
  serverExternalPackages: ["@prisma/client", "@react-pdf/renderer"],
  poweredByHeader: false,
  allowedDevOrigins: proxyHosts,
  experimental: {
    serverActions: { allowedOrigins: proxyHosts },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Client links are private: never index them.
      { source: "/intake/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
