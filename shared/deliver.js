// ---------------------------------------------------------------------------
// Delivery of a validated form submission (server-side only).
//  1. Record in the leads database (D1 binding DB), when the binding exists. This gives
//     the request its reference number (CDO-2026-0001…), shown to the visitor.
//  2. Email notification through Resend, when RESEND_API_KEY + MAIL_FROM are set.
// The visitor is told "sent" ONLY if at least one of them really succeeded:
// Resend returned a message id, or D1 confirmed the insert.
// ---------------------------------------------------------------------------
import { saveLead, setEmailStatus } from "./leads-store.js";

const DEFAULT_TO = "dhiaouni@consulting-cdo.com";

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
  const canMail = !!(env.RESEND_API_KEY && env.MAIL_FROM);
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
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO || DEFAULT_TO], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text }),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.id) emailId = out.id;
      else emailError = "provider_error";
    } catch {
      emailError = "provider_unreachable";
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
