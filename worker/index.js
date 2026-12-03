// ---------------------------------------------------------------------------
// Cloudflare Worker entry point (the site is deployed as a Worker with static assets).
// Static files in dist/ are served directly by Cloudflare; only /api/* reaches this
// script (see "run_worker_first" in wrangler.jsonc), which runs the same handlers as
// the Pages Functions in functions/api/. /admin and /api/admin/* (dashboard, behind
// Cloudflare Access) are handled by worker/admin.js. A daily scheduled job deletes
// leads older than the retention period (shared/leads-store.js).
// ---------------------------------------------------------------------------
import * as inquiry from "../functions/api/inquiry.js";
import * as contact from "../functions/api/contact.js";
import { handleAdmin, isAdminPath } from "./admin.js";
import { purgeOld, ensureSchema } from "../shared/leads-store.js";
import { alertWebhook } from "../shared/deliver.js";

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
    if (isAdminPath(url.pathname)) {
      try {
        return await handleAdmin(request, env);
      } catch (err) {
        console.error("admin_error", url.pathname, err && err.message);
        return new Response(JSON.stringify({ ok: false, code: "server_error" }), { status: 500, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
      }
    }
    // Health check for an uptime monitor: 200 when the Worker (and database, if bound) respond.
    if (url.pathname === "/api/health") {
      let ok = true;
      if (env.DB) { try { await env.DB.prepare("SELECT 1").first(); } catch { ok = false; } }
      return withHeaders(new Response(JSON.stringify({ ok }), { status: ok ? 200 : 503, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }));
    }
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

  // Daily retention job (cron in wrangler.jsonc).
  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    const removed = await purgeOld(env.DB, env.RETENTION_DAYS);
    console.log("leads_purged", removed);
    // Daily reminder if new requests could not be emailed in the last 24 hours.
    await ensureSchema(env.DB);
    const since = new Date(Date.now() - 86400_000).toISOString();
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM leads WHERE email_status = 'failed' AND status = 'new' AND created_at >= ?").bind(since).first();
    if (row && row.n) await alertWebhook(env, `CDO Consulting — ${row.n} demande(s) reçue(s) ces dernières 24 h n’ont pas pu être envoyée(s) par email. Consultez le tableau de bord /admin/.`);
  },
};
