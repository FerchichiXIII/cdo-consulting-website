// ---------------------------------------------------------------------------
// Admin authentication through Cloudflare Access (Zero Trust). Server-side only.
// Cloudflare Access sits in front of /admin and /api/admin: it asks the person to
// sign in (one-time code by email, or another identity provider) and then adds a
// signed token (JWT) to every request. This file checks that token's signature,
// audience, issuer and expiry, so the admin area stays closed even if Access were
// misconfigured or bypassed (e.g. through another hostname).
//
//   ACCESS_TEAM_DOMAIN  (required) e.g. https://cdo-consulting.cloudflareaccess.com
//   ACCESS_AUD          (required) "Application Audience (AUD) Tag" of the Access app
//   ADMIN_EMAILS        (optional) comma-separated allow-list checked on top of Access
//
// Without ACCESS_TEAM_DOMAIN and ACCESS_AUD the admin area is closed (fails closed).
// No password or key is stored in the code.
// ---------------------------------------------------------------------------

const keyCache = new Map(); // team domain → { at, keys: Map<kid, CryptoKey> }
const KEY_TTL_MS = 10 * 60_000;

const b64urlBytes = s => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
};
const b64urlJson = s => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

export function accessConfigured(env) {
  return !!(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD);
}

function teamOrigin(env) {
  const raw = String(env.ACCESS_TEAM_DOMAIN).trim().replace(/\/+$/, "");
  return /^https:\/\//.test(raw) ? raw : `https://${raw}`;
}

async function signingKeys(team, force = false) {
  const hit = keyCache.get(team);
  if (hit && !force && Date.now() - hit.at < KEY_TTL_MS) return hit.keys;
  const res = await fetch(`${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error("certs_unavailable");
  const { keys = [] } = await res.json();
  const map = new Map();
  for (const jwk of keys) {
    if (jwk.kty !== "RSA") continue;
    map.set(jwk.kid, await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]));
  }
  keyCache.set(team, { at: Date.now(), keys: map });
  return map;
}

function tokenFrom(request) {
  const h = request.headers.get("cf-access-jwt-assertion");
  if (h) return h;
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  return m ? m[1] : "";
}

// Returns { email } when the request carries a valid Access token, otherwise null.
export async function verifyAccess(request, env) {
  if (!accessConfigured(env)) return null;
  const token = tokenFrom(request);
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const header = b64urlJson(parts[0]);
    const payload = b64urlJson(parts[1]);
    if (header.alg !== "RS256") return null;
    const team = teamOrigin(env);
    let keys = await signingKeys(team);
    if (!keys.has(header.kid)) keys = await signingKeys(team, true); // key rotation
    const key = keys.get(header.kid);
    if (!key) return null;
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!valid) return null;
    const t = Math.floor(Date.now() / 1000);
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(env.ACCESS_AUD)) return null;
    if (payload.iss !== team) return null;
    if (!(payload.exp > t) || (payload.nbf && payload.nbf > t + 60)) return null;
    const email = String(payload.email || "").toLowerCase();
    if (!email) return null;
    const allow = String(env.ADMIN_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    if (allow.length && !allow.includes(email)) return null;
    return { email };
  } catch {
    return null;
  }
}
