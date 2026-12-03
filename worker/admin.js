// ---------------------------------------------------------------------------
// Admin dashboard — /admin/ (page) and /api/admin/* (JSON), behind Cloudflare Access.
// Every route checks the Access token first (shared/access-auth.js); nothing is
// served to an unauthenticated visitor, not even the page shell.
// ---------------------------------------------------------------------------
import { verifyAccess, accessConfigured } from "../shared/access-auth.js";
import { listLeads, getLead, updateLead, deleteLead, allLeads, toCsv, STATUSES, FORMS } from "../shared/leads-store.js";
import { PAGE_HTML, APP_JS, APP_CSS } from "./admin-assets.js";

const BASE_HEADERS = {
  "cache-control": "no-store",
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const respond = (status, body, type) => new Response(body, { status, headers: { ...BASE_HEADERS, "content-type": type } });
const json = (status, body) => respond(status, JSON.stringify(body), "application/json; charset=utf-8");
const page = (status, title, msg) => respond(status, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="stylesheet" href="/admin/app.css"></head><body class="msg"><main><h1>${title}</h1>${msg}</main></body></html>`, "text/html; charset=utf-8");

export const isAdminPath = p => p === "/admin" || p.startsWith("/admin/") || p.startsWith("/api/admin/");

// `authenticate` is injectable so the local preview server can run the dashboard without Access.
export async function handleAdmin(request, env, authenticate = verifyAccess) {
  const url = new URL(request.url);
  const p = url.pathname;
  const isApi = p.startsWith("/api/");

  if (p === "/admin/app.css") return respond(200, APP_CSS, "text/css; charset=utf-8"); // styles only, no data

  if (authenticate === verifyAccess && !accessConfigured(env)) {
    return isApi ? json(503, { ok: false, code: "admin_not_configured" })
      : page(503, "Espace d’administration non activé", "<p>L’accès sécurisé (Cloudflare Access) n’est pas encore configuré pour ce site. Voir le README, section « Tableau de bord ».</p>");
  }
  const user = await authenticate(request, env);
  if (!user) {
    return isApi ? json(401, { ok: false, code: "unauthorized" })
      : page(403, "Accès refusé", `<p>Cette page est réservée à l’équipe CDO Consulting.</p><p><a href="/cdn-cgi/access/logout">Se reconnecter</a></p>`);
  }

  if (p === "/admin") return new Response(null, { status: 301, headers: { ...BASE_HEADERS, location: "/admin/" } });
  if (p === "/admin/") return respond(200, PAGE_HTML, "text/html; charset=utf-8");
  if (p === "/admin/app.js") return respond(200, APP_JS, "text/javascript; charset=utf-8");
  if (!isApi) return page(404, "Page introuvable", `<p><a href="/admin/">Retour au tableau de bord</a></p>`);

  // Write requests must come from the dashboard itself (CSRF protection).
  if (!["GET", "HEAD"].includes(request.method)) {
    const origin = request.headers.get("origin") || "";
    if (origin !== url.origin) return json(403, { ok: false, code: "forbidden_origin" });
  }
  if (p === "/api/admin/me") return json(200, { ok: true, email: user.email, db: !!env.DB, statuses: STATUSES, forms: FORMS });
  if (!env.DB) return json(503, { ok: false, code: "db_missing" });

  if (p === "/api/admin/leads" && request.method === "GET") {
    const q = url.searchParams;
    const out = await listLeads(env.DB, { status: q.get("status") || "", form: q.get("form") || "", q: q.get("q") || "", limit: q.get("limit") || 100, offset: q.get("offset") || 0 });
    return json(200, { ok: true, ...out });
  }
  if (p === "/api/admin/export.csv" && request.method === "GET") {
    const csv = toCsv(await allLeads(env.DB));
    const day = new Date().toISOString().slice(0, 10);
    return new Response(csv, { headers: { ...BASE_HEADERS, "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="cdo-demandes-${day}.csv"` } });
  }
  const m = p.match(/^\/api\/admin\/leads\/([0-9a-f-]{36})$/);
  if (m) {
    const id = m[1];
    if (request.method === "GET") {
      const lead = await getLead(env.DB, id);
      return lead ? json(200, { ok: true, lead }) : json(404, { ok: false, code: "not_found" });
    }
    if (request.method === "PATCH") {
      if (!(request.headers.get("content-type") || "").includes("application/json")) return json(415, { ok: false, code: "bad_content_type" });
      let body;
      try { body = JSON.parse((await request.text()).slice(0, 10_000)); } catch { return json(400, { ok: false, code: "bad_json" }); }
      const r = await updateLead(env.DB, id, { status: body.status, note: body.note });
      if (r.error) return json(422, { ok: false, code: r.error });
      return r.changed ? json(200, { ok: true }) : json(404, { ok: false, code: "not_found" });
    }
    if (request.method === "DELETE") {
      return (await deleteLead(env.DB, id)) ? json(200, { ok: true }) : json(404, { ok: false, code: "not_found" });
    }
    return json(405, { ok: false, code: "method_not_allowed" });
  }
  return json(404, { ok: false, code: "not_found" });
}
