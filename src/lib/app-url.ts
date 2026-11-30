/**
 * Public base URL of the app (used in client links and emails).
 * APP_URL is read at runtime. NEXT_PUBLIC_APP_URL is still honoured for older
 * .env files, but Next.js fixes NEXT_PUBLIC_* values at build time.
 *
 * On Replit no APP_URL is set by hand, so the repl's own public hostname is
 * used instead: REPLIT_DOMAINS for a deployment, REPLIT_DEV_DOMAIN while the
 * repl is simply running. An explicit APP_URL always wins.
 */
function replitAppUrl(): string | null {
  const host =
    process.env.REPLIT_DOMAINS?.split(",")[0]?.trim() ||
    process.env.REPLIT_DEV_DOMAIN?.trim();
  return host ? `https://${host.replace(/^https?:\/\//, "")}` : null;
}

export function configuredAppUrl(): string | null {
  const url =
    process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || replitAppUrl();
  return url ? url.replace(/\/+$/, "") : null;
}
