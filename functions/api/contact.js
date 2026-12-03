// ---------------------------------------------------------------------------
// Cloudflare Pages Function — POST /api/contact
// Quick contact form of the contact page, "reply by email" option only.
// (The "WhatsApp" option never reaches the server: the browser opens a
// prefilled WhatsApp message that the visitor sends themselves.)
// Same environment variables and protections as /api/inquiry:
//   RESEND_API_KEY, MAIL_FROM (required) · MAIL_TO, TURNSTILE_SECRET, ALLOWED_ORIGINS (optional)
// The endpoint NEVER reports success unless Resend accepted the message.
// ---------------------------------------------------------------------------
import { validateContact, contactText, servicesLabel, CONTACT_FIELDS } from "../../shared/contact-schema.js";
import { originAllowed, rateLimited } from "../../shared/request-guard.js";

const DEFAULT_TO = "dhiaouni@consulting-cdo.com";
const MAX_BODY = 20_000;
const MIN_FILL_MS = 3_000;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = s => String(s).replace(/[\r\n]+/g, " ").slice(0, 120);

function sanitize(raw) {
  const d = {};
  for (const k of Object.keys(CONTACT_FIELDS)) {
    if (k === "consentPrivacy" || k === "services") continue;
    d[k] = typeof raw[k] === "string" ? raw[k].trim() : "";
  }
  d.services = Array.isArray(raw.services) ? raw.services.filter(v => typeof v === "string").slice(0, 10) : [];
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

export function renderContactEmail(d, meta) {
  const name = `${d.firstName} ${d.lastName}`;
  const service = servicesLabel(d.services, "fr");
  const row = (k, v) => `<tr><td style="padding:7px 12px 7px 0;color:#657487;font:13px Arial,sans-serif;vertical-align:top;width:34%">${esc(k)}</td><td style="padding:7px 0;color:#10243A;font:14px Arial,sans-serif;white-space:pre-wrap">${esc(v)}</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#F5F6F7;padding:24px">
  <table role="presentation" style="max-width:640px;margin:auto;background:#fff;border-radius:10px;overflow:hidden;border-collapse:collapse;width:100%">
  <tr><td style="background:#10243A;padding:22px 28px;color:#fff;font:600 18px Georgia,serif">CDO Consulting — Nouveau message (page contact)</td></tr>
  <tr><td style="padding:16px 28px 28px"><table role="presentation" style="width:100%;border-collapse:collapse">
  ${row("Prénom", d.firstName)}${row("Nom", d.lastName)}${row("Service(s) souhaité(s)", service)}${row("Réponse souhaitée", "Par email")}${row("Email", d.email)}${row("Description", d.description)}
  </table>
  <p style="margin-top:24px;font:12px Arial,sans-serif;color:#657487">Envoyé depuis ${esc(meta.page || "la page contact")} · langue du site : ${esc(meta.siteLang)} · ${esc(meta.date)}.<br>
  Répondre directement à cet email répond au prospect.</p></td></tr></table></body></html>`;
  const text = `Nouveau message — page contact CDO Consulting\n\n${contactText(d, "fr")}\n\nEnvoyé le ${meta.date} — langue du site : ${meta.siteLang}`;
  return { html, text, subject: `Contact — ${clean(name)} (${clean(service)})` };
}

export async function onRequestPost({ request, env }) {
  // Origin check (CSRF hardening): same origin by default, or ALLOWED_ORIGINS when set
  if (!originAllowed(request, env)) return json(403, { ok: false, code: "forbidden_origin" });
  // Per-IP rate limit (Workers Rate Limiting binding FORM_LIMITER)
  if (await rateLimited(request, env)) return json(429, { ok: false, code: "rate_limited" });

  if (!(request.headers.get("content-type") || "").includes("application/json")) return json(415, { ok: false, code: "bad_content_type" });
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY) return json(413, { ok: false, code: "too_large" });

  let body;
  try {
    const txt = await request.text();
    if (txt.length > MAX_BODY) return json(413, { ok: false, code: "too_large" });
    body = JSON.parse(txt);
  } catch { return json(400, { ok: false, code: "bad_json" }); }
  if (!body || typeof body !== "object" || !body.data || typeof body.data !== "object") return json(400, { ok: false, code: "bad_payload" });

  if (body.hp) return json(400, { ok: false, code: "spam" });
  if (!(Number(body.elapsedMs) >= MIN_FILL_MS)) return json(400, { ok: false, code: "too_fast" });

  if (env.TURNSTILE_SECRET) {
    const ok = await verifyTurnstile(env.TURNSTILE_SECRET, body.turnstileToken, request.headers.get("cf-connecting-ip"));
    if (!ok) return json(400, { ok: false, code: "captcha" });
  }

  const d = sanitize(body.data);
  const errors = validateContact(d);
  if (Object.keys(errors).length) return json(422, { ok: false, code: "invalid", errors });
  // Only the email option is sent from the server.
  if (d.contactMethod !== "email") return json(422, { ok: false, code: "invalid", errors: { contactMethod: "option" } });

  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return json(503, { ok: false, code: "not_configured" });

  const meta = {
    page: typeof body.page === "string" ? body.page.slice(0, 200) : "",
    siteLang: body.siteLang === "en" ? "en" : "fr",
    date: new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) + " (heure de Paris)",
  };
  const mail = renderContactEmail(d, meta);

  let res;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO || DEFAULT_TO], reply_to: d.email, subject: mail.subject, html: mail.html, text: mail.text }),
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
