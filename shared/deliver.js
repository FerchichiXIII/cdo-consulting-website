// ---------------------------------------------------------------------------
// Delivery of a validated form submission (server-side only).
//  1. Record in the leads database (D1 binding DB), when the binding exists. This gives
//     the request its reference number (CDO-2026-0001…), shown to the visitor.
//  2. Email notification, through either:
//     - Cloudflare Email (preferred): the "MAILER" send_email binding (wrangler.jsonc) and the
//       MAIL_TO secret, a verified Email Routing destination address. Sender: MAIL_SENDER, or
//       site@consulting-cdo.com by default (the domain uses Cloudflare Email Routing); or
//     - Resend: RESEND_API_KEY + MAIL_FROM.
// The visitor is told "sent" ONLY if at least one of them really succeeded:
// the email provider accepted the message, or D1 confirmed the insert.
// ---------------------------------------------------------------------------
import { saveLead, setEmailStatus } from "./leads-store.js";

const DEFAULT_TO = "dhiaouni@consulting-cdo.com";
const DEFAULT_SENDER = "site@consulting-cdo.com";

// EmailMessage comes from the Workers runtime module "cloudflare:email" (loaded only when used,
// so the code also runs in Node tests, which inject a stand-in with _setEmailMessageClass).
let EmailMessageClass = null;
export function _setEmailMessageClass(c) { EmailMessageClass = c; }
async function emailMessageClass() {
  if (!EmailMessageClass) EmailMessageClass = (await import("cloudflare:email")).EmailMessage;
  return EmailMessageClass;
}

const oneLine = s => String(s ?? "").replace(/[\r\n]+/g, " ").trim();
const isEmail = s => /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:]+$/.test(s);
function b64(str) {
  let bin = "";
  for (const b of new TextEncoder().encode(str)) bin += String.fromCharCode(b);
  return btoa(bin);
}
// RFC 2047 encoded-words, split so each stays short (≤ 45 bytes of text per word).
function encodeHeader(str) {
  if (/^[\x20-\x7e]*$/.test(str)) return str;
  const words = [];
  let chunk = "";
  for (const ch of str) {
    if (new TextEncoder().encode(chunk + ch).length > 45) { words.push(chunk); chunk = ""; }
    chunk += ch;
  }
  if (chunk) words.push(chunk);
  return words.map(w => `=?UTF-8?B?${b64(w)}?=`).join("\r\n ");
}
const wrap76 = s => s.replace(/.{1,76}/g, "$&\r\n");

// Raw MIME message (text + HTML) for the Cloudflare send_email binding.
export function buildMime({ from, to, replyTo, subject, text, html }) {
  const boundary = "cdo-" + crypto.randomUUID();
  const head = [
    `From: Site CDO Consulting <${from}>`,
    `To: <${to}>`,
    ...(replyTo && isEmail(oneLine(replyTo)) ? [`Reply-To: <${oneLine(replyTo)}>`] : []),
    `Subject: ${encodeHeader(oneLine(subject))}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${from.split("@")[1]}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type, body) => [`--${boundary}`, `Content-Type: ${type}; charset=utf-8`, "Content-Transfer-Encoding: base64", "", wrap76(b64(body || ""))].join("\r\n");
  return [...head, "", part("text/plain", text), part("text/html", html), `--${boundary}--`, ""].join("\r\n");
}

async function sendViaCloudflare(env, m, replyTo) {
  const from = env.MAIL_SENDER || DEFAULT_SENDER;
  const raw = buildMime({ from, to: env.MAIL_TO, replyTo, subject: m.subject, text: m.text, html: m.html });
  const EmailMessage = await emailMessageClass();
  await env.MAILER.send(new EmailMessage(from, env.MAIL_TO, raw));
  return "cf-email";
}

async function sendViaResend(env, m, replyTo) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO || DEFAULT_TO], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text }),
  });
  const out = await res.json().catch(() => ({}));
  if (res.ok && out.id) return out.id;
  throw new Error("provider_error");
}

export const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// Optional alert when a lead could not be emailed: ALERT_WEBHOOK_URL (Slack, Discord, ntfy.sh,
// Google Chat… any URL accepting a JSON POST). The message contains no personal data.
export async function alertWebhook(env, message) {
  if (!env.ALERT_WEBHOOK_URL || !/^https:\/\//.test(env.ALERT_WEBHOOK_URL)) return false;
  try {
    const r = await fetch(env.ALERT_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: message, content: message }) });
    return r.ok;
  } catch {
    return false;
  }
}

// mail: { subject, html, text } or a function (ref) => { subject, html, text }
export async function deliver(env, { mail, replyTo, lead }) {
  const viaCloudflare = !!(env.MAILER && typeof env.MAILER.send === "function" && env.MAIL_TO);
  const canMail = viaCloudflare || !!(env.RESEND_API_KEY && env.MAIL_FROM);
  const canStore = !!(env.DB && typeof env.DB.prepare === "function");
  if (!canMail && !canStore) return json(503, { ok: false, code: "not_configured" });

  let saved = null;
  if (canStore) {
    try {
      saved = await saveLead(env.DB, { ...lead, emailStatus: canMail ? "pending" : "not_sent" });
    } catch (err) {
      console.error("lead_store_error", err && err.message);
    }
  }
  const ref = saved ? saved.ref : "";

  let emailId = null, emailError = null;
  if (canMail) {
    const m = typeof mail === "function" ? mail(ref) : mail;
    try {
      emailId = viaCloudflare ? await sendViaCloudflare(env, m, replyTo) : await sendViaResend(env, m, replyTo);
    } catch (err) {
      emailError = err && err.message === "provider_error" ? "provider_error" : "provider_unreachable";
      if (viaCloudflare) console.error("cf_email_error", err && err.message);
    }
    if (emailError) {
      console.error("lead_email_failed", lead.form, ref || "(not stored)", emailError);
      await alertWebhook(env, `CDO Consulting — l’email de notification d’une nouvelle demande a échoué (${emailError}). ` +
        (saved ? `La demande ${ref} est enregistrée : consultez le tableau de bord /admin/.` : "La demande n’a PAS pu être enregistrée en base : vérifiez la configuration."));
    }
    if (saved) {
      try { await setEmailStatus(env.DB, saved.id, emailId ? "sent" : "failed"); }
      catch (err) { console.error("lead_status_error", err && err.message); }
    }
  }

  if (saved || emailId) return json(200, { ok: true, id: saved ? saved.id : emailId, ref, stored: !!saved, emailed: !!emailId });
  return json(502, { ok: false, code: emailError || "store_error" });
}
