// ---------------------------------------------------------------------------
// Cloudflare Pages Function — POST /api/inquiry
// Validates the inquiry server-side and sends it by email through Resend
// (https://resend.com). Secrets live in Cloudflare environment variables:
//
//   RESEND_API_KEY     (required)  Resend API key — secret
//   MAIL_FROM          (required)  e.g. "CDO Consulting <site@consulting-cdo.com>"
//                                  (domain must be verified in Resend)
//   MAIL_TO            (optional)  defaults to dhiaouni@consulting-cdo.com
//   TURNSTILE_SECRET   (optional)  enables Cloudflare Turnstile verification
//   ALLOWED_ORIGINS    (optional)  comma-separated list (default: same origin only), e.g.
//                                  "https://consulting-cdo.com,https://www.consulting-cdo.com"
//
// The endpoint NEVER reports success unless Resend accepted the message.
// ---------------------------------------------------------------------------
import { validateAll, buildSummary, DEPARTMENTS } from "../../shared/form-schema.js";
import { originAllowed, rateLimited } from "../../shared/request-guard.js";

const DEFAULT_TO = "dhiaouni@consulting-cdo.com";
const MAX_BODY = 60_000;
const MIN_FILL_MS = 4_000;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = s => String(s).replace(/[\r\n]+/g, " ").slice(0, 150);

// Only keep known fields (and coerce types) so nothing unexpected reaches the email.
function sanitize(raw) {
  const d = {};
  const str = k => (typeof raw[k] === "string" ? raw[k].trim() : raw[k] == null ? "" : String(raw[k]));
  const arr = k => (Array.isArray(raw[k]) ? raw[k].filter(v => typeof v === "string").slice(0, 12) : []);
  for (const k of ["fullName", "company", "email", "phone", "country", "website", "legalForm", "sector", "companySize",
    "currentSoftware", "comptaVolume", "comptaSoftware", "comptaVat", "comptaRecurrence", "paieSoftware", "paieMonthly",
    "paieDsn", "paieRecurrence", "financeTools", "consultObjective", "consultTimeline", "consultStatus", "description",
    "startDate", "engagementType", "contactMethod", "language"]) d[k] = str(k);
  for (const k of ["employeeCount", "paieEmployees"]) d[k] = raw[k] === "" || raw[k] == null ? "" : Number(raw[k]);
  for (const k of ["departments", "comptaSupport", "financeNeeds", "consultType"]) d[k] = arr(k);
  d.consentPrivacy = raw.consentPrivacy === true;
  return d;
}

async function verifyTurnstile(secret, token, ip) {
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const out = await r.json().catch(() => ({}));
  return out.success === true;
}

export function renderEmail(d, meta) {
  const sections = buildSummary(d, "fr");
  const deps = DEPARTMENTS.filter(x => d.departments.includes(x.v)).map(x => x.fr).join(", ");
  const rowsHtml = sections.map(sec => `
    <tr><td colspan="2" style="padding:18px 0 6px;font:600 15px Georgia,serif;color:#10243A;border-bottom:2px solid #C7A66A">${esc(sec.title)}</td></tr>
    ${sec.rows.map(r => `<tr><td style="padding:7px 12px 7px 0;color:#657487;font:13px Arial,sans-serif;vertical-align:top;width:38%">${esc(r.label)}</td>
    <td style="padding:7px 0;color:#10243A;font:14px Arial,sans-serif;white-space:pre-wrap">${esc(r.value)}</td></tr>`).join("")}`).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F5F6F7;padding:24px">
  <table role="presentation" style="max-width:680px;margin:auto;background:#fff;border-radius:10px;overflow:hidden;border-collapse:collapse;width:100%">
  <tr><td style="background:#10243A;padding:22px 28px;color:#fff;font:600 18px Georgia,serif">CDO Consulting — Nouvelle demande d’accompagnement</td></tr>
  <tr><td style="padding:8px 28px 28px"><table role="presentation" style="width:100%;border-collapse:collapse">
  <tr><td colspan="2" style="padding:16px 0 4px;font:14px Arial,sans-serif;color:#10243A"><strong>${esc(d.fullName)}</strong> — ${esc(d.company)}<br>
  <a href="mailto:${esc(d.email)}">${esc(d.email)}</a> · ${esc(d.phone)}<br><span style="color:#657487">Départements : ${esc(deps)}</span></td></tr>
  ${rowsHtml}
  </table>
  <p style="margin-top:24px;font:12px Arial,sans-serif;color:#657487">Envoyé depuis ${esc(meta.page || "le formulaire du site")} · langue du site : ${esc(meta.siteLang)} · ${esc(meta.date)}.<br>
  Répondre directement à cet email répond au prospect.</p></td></tr></table></body></html>`;
  const text = `Nouvelle demande d'accompagnement — CDO Consulting\n\n` +
    sections.map(sec => `== ${sec.title} ==\n` + sec.rows.map(r => `${r.label} : ${r.value}`).join("\n")).join("\n\n") +
    `\n\nEnvoyé le ${meta.date} — langue du site : ${meta.siteLang}`;
  const subject = `Demande d’accompagnement — ${clean(d.company)} (${clean(deps)})`;
  return { html, text, subject };
}

export async function onRequestPost({ request, env }) {
  // Origin check (CSRF hardening): same origin by default, or ALLOWED_ORIGINS when set
  if (!originAllowed(request, env)) return json(403, { ok: false, code: "forbidden_origin" });
  // Per-IP rate limit (Workers Rate Limiting binding FORM_LIMITER)
  if (await rateLimited(request, env)) return json(429, { ok: false, code: "rate_limited" });

  if (!(request.headers.get("content-type") || "").includes("application/json")) return json(415, { ok: false, code: "bad_content_type" });
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY) return json(413, { ok: false, code: "too_large" });

  let body;
  try {
    const txt = await request.text();
    if (txt.length > MAX_BODY) return json(413, { ok: false, code: "too_large" });
    body = JSON.parse(txt);
  } catch { return json(400, { ok: false, code: "bad_json" }); }
  if (!body || typeof body !== "object" || typeof body.data !== "object") return json(400, { ok: false, code: "bad_payload" });

  // Anti-spam: honeypot + minimum fill time
  if (body.hp) return json(400, { ok: false, code: "spam" });
  if (!(Number(body.elapsedMs) >= MIN_FILL_MS)) return json(400, { ok: false, code: "too_fast" });

  if (env.TURNSTILE_SECRET) {
    const ok = await verifyTurnstile(env.TURNSTILE_SECRET, body.turnstileToken, request.headers.get("cf-connecting-ip"));
    if (!ok) return json(400, { ok: false, code: "captcha" });
  }

  const d = sanitize(body.data);
  const errors = validateAll(d);
  if (Object.keys(errors).length) return json(422, { ok: false, code: "invalid", errors });

  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return json(503, { ok: false, code: "not_configured" });

  const meta = {
    page: typeof body.page === "string" ? body.page.slice(0, 200) : "",
    siteLang: body.siteLang === "en" ? "en" : "fr",
    date: new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) + " (heure de Paris)",
  };
  const mail = renderEmail(d, meta);

  let res;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [env.MAIL_TO || DEFAULT_TO],
        reply_to: d.email,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
    });
  } catch {
    return json(502, { ok: false, code: "provider_unreachable" });
  }
  const out = await res.json().catch(() => ({}));
  if (!res.ok || !out.id) return json(502, { ok: false, code: "provider_error" });
  return json(200, { ok: true, id: out.id });
}

export function onRequest({ request }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "POST" } });
  return json(405, { ok: false, code: "method_not_allowed" });
}
