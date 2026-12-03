// ---------------------------------------------------------------------------
// Shared protections for the form endpoints (/api/inquiry, /api/contact).
//  • Origin check: only the site itself may post. ALLOWED_ORIGINS (comma-separated)
//    overrides the default, which is "same origin as the request".
//  • Rate limit: env.FORM_LIMITER (Workers Rate Limiting binding, see wrangler.jsonc),
//    keyed by visitor IP. Skipped when the binding is absent (local dev, tests).
// Server-side only — never copied to the browser.
// ---------------------------------------------------------------------------
export function originAllowed(request, env) {
  const origin = request.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  if (allowed.length) return allowed.includes(origin);
  return origin !== "" && origin === new URL(request.url).origin;
}

export async function rateLimited(request, env) {
  if (!env.FORM_LIMITER || typeof env.FORM_LIMITER.limit !== "function") return false;
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  try {
    const { success } = await env.FORM_LIMITER.limit({ key: ip });
    return !success;
  } catch {
    return false; // never block real visitors because the limiter itself failed
  }
}
