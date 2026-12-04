/**
 * Private preview gate. When PREVIEW_PASSWORD is set (for example on a Netlify
 * preview), every page asks for that password first. The browser keeps a
 * signed cookie, never the password itself. Leave PREVIEW_PASSWORD unset for
 * local development and tests.
 */
export const PREVIEW_COOKIE = "gua_preview";
export const PREVIEW_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Paths that stay reachable without the preview password. */
const EXEMPT = ["/preview-access", "/api/preview-access", "/api/stripe/webhook", "/manifest.webmanifest", "/robots.txt"];

export function previewPassword(): string {
  return process.env.PREVIEW_PASSWORD?.trim() ?? "";
}

export function isPreviewExempt(pathname: string): boolean {
  return EXEMPT.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** The cookie value: an HMAC of the password, keyed with the server secret. */
export async function previewToken(password: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret || "preview"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`preview:${password}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares two strings without stopping at the first difference. */
export function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Only same-site paths are allowed as the place to return to. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}
