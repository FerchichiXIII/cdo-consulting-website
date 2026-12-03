// ---------------------------------------------------------------------------
// Cloudflare Worker entry point (the site is deployed as a Worker with static assets).
// Static files in dist/ are served directly by Cloudflare; only /api/* reaches this
// script (see "run_worker_first" in wrangler.jsonc), which runs the same handlers as
// the Pages Functions in functions/api/.
// ---------------------------------------------------------------------------
import * as inquiry from "../functions/api/inquiry.js";
import * as contact from "../functions/api/contact.js";

const API = { "/api/inquiry": inquiry, "/api/contact": contact };

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "x-robots-tag": "noindex",
};

function withHeaders(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const mod = API[url.pathname];
    if (mod) {
      try {
        const res = request.method === "POST" ? await mod.onRequestPost({ request, env, ctx }) : mod.onRequest({ request, env });
        return withHeaders(res);
      } catch (err) {
        console.error("api_error", url.pathname, err && err.message);
        return withHeaders(new Response(JSON.stringify({ ok: false, code: "server_error" }), { status: 500, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }));
      }
    }
    if (url.pathname.startsWith("/api/")) {
      return withHeaders(new Response(JSON.stringify({ ok: false, code: "not_found" }), { status: 404, headers: { "content-type": "application/json; charset=utf-8" } }));
    }
    return env.ASSETS.fetch(request);
  },
};
