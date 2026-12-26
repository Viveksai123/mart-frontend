/**
 * Referral deep links.
 *   /r/FMABC123                 → invite landing page, then home
 *   /r/FMABC123?to=/products    → invite landing page, then the given page
 *   /any/page?ref=FMABC123      → the code is remembered silently on any page
 * The code is kept for 30 days (or until sign-up) so it survives browsing before login.
 */
export const REF_KEY = "fm_ref";
const REF_AT_KEY = "fm_ref_at";
const TTL_MS = 30 * 24 * 3600 * 1000;

export const normalizeCode = (c: string) => c.replace(/\s+/g, "").toUpperCase();
export const isValidCode = (c: string) => /^[A-Z0-9]{4,20}$/.test(normalizeCode(c));

export function storeRef(code: string) {
  if (!isValidCode(code)) return;
  localStorage.setItem(REF_KEY, normalizeCode(code));
  localStorage.setItem(REF_AT_KEY, String(Date.now()));
}

export function getStoredRef(): string | null {
  if (typeof window === "undefined") return null;
  const code = localStorage.getItem(REF_KEY);
  const at = Number(localStorage.getItem(REF_AT_KEY) || Date.now());
  if (!code) return null;
  if (Date.now() - at > TTL_MS) {
    clearStoredRef();
    return null;
  }
  return code;
}

export function clearStoredRef() {
  localStorage.removeItem(REF_KEY);
  localStorage.removeItem(REF_AT_KEY);
}

/** Only allow same-site relative paths (prevents open redirects) */
export function safePath(to: string | null | undefined): string | null {
  return to && to.startsWith("/") && !to.startsWith("//") && !to.startsWith("/\\") ? to : null;
}

/** Shareable invite link, optionally opening a specific page after the invite screen */
export function inviteLink(code: string, to?: string) {
  const base = `${window.location.origin}/r/${encodeURIComponent(code)}`;
  const dest = safePath(to);
  return dest && dest !== "/" ? `${base}?to=${encodeURIComponent(dest)}` : base;
}

/** Add ?ref=CODE to any page link (e.g. sharing a group order) */
export function withRef(path: string, code: string) {
  const url = new URL(path, window.location.origin);
  url.searchParams.set("ref", code);
  return url.toString();
}
