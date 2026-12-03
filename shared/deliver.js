// ---------------------------------------------------------------------------
// Delivery of a validated form submission (server-side only).
//  1. Email notification through Resend, when RESEND_API_KEY + MAIL_FROM are set.
//  2. Record in the leads database (D1 binding DB), when the binding exists.
// The visitor is told "sent" ONLY if at least one of them really succeeded:
// Resend returned a message id, or D1 confirmed the insert.
// ---------------------------------------------------------------------------
import { saveLead } from "./leads-store.js";

const DEFAULT_TO = "dhiaouni@consulting-cdo.com";

export const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export async function deliver(env, { mail, replyTo, lead }) {
  const canMail = !!(env.RESEND_API_KEY && env.MAIL_FROM);
  const canStore = !!(env.DB && typeof env.DB.prepare === "function");
  if (!canMail && !canStore) return json(503, { ok: false, code: "not_configured" });

  let emailId = null, emailError = null;
  if (canMail) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO || DEFAULT_TO], reply_to: replyTo, subject: mail.subject, html: mail.html, text: mail.text }),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.id) emailId = out.id;
      else emailError = "provider_error";
    } catch {
      emailError = "provider_unreachable";
    }
  }

  let leadId = null;
  if (canStore) {
    try {
      leadId = await saveLead(env.DB, { ...lead, emailStatus: emailId ? "sent" : canMail ? "failed" : "not_sent" });
    } catch (err) {
      console.error("lead_store_error", err && err.message);
    }
  }

  if (leadId || emailId) return json(200, { ok: true, id: leadId || emailId, stored: !!leadId, emailed: !!emailId });
  return json(502, { ok: false, code: emailError || "store_error" });
}
