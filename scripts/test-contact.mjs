// Tests for functions/api/contact.js (quick contact form). Resend is mocked: these tests check
// validation, payload and error handling — not real delivery (that needs a live API key).
import assert from "node:assert/strict";
import { onRequestPost, onRequest } from "../functions/api/contact.js";
import { validateContact, contactText } from "../shared/contact-schema.js";

const base = { firstName: "Camille", lastName: "Martin", services: ["paie", "finance"], description: "Nous souhaitons externaliser la paie de 12 salariés.", contactMethod: "email", email: "camille@exemple.fr", consentPrivacy: true };
const env = { RESEND_API_KEY: "re_test", MAIL_FROM: "CDO <site@consulting-cdo.com>" };
const req = (body, headers = {}) => new Request("https://consulting-cdo.com/api/contact", {
  method: "POST", headers: { "content-type": "application/json", origin: "https://consulting-cdo.com", ...headers }, body: JSON.stringify(body),
});
const payload = (data = base, extra = {}) => ({ data, hp: "", elapsedMs: 20000, page: "/contact/", siteLang: "fr", ...extra });

let sent = [];
let providerStatus = 200;
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://api.resend.com/emails");
  sent.push(JSON.parse(init.body));
  return new Response(JSON.stringify(providerStatus === 200 ? { id: "email_456" } : { message: "fail" }), { status: providerStatus });
};
const run = async (r, e = env) => { const res = await onRequestPost({ request: r, env: e }); return { status: res.status, body: await res.json() }; };
let n = 0; const ok = m => console.log(`  ✓ ${++n}. ${m}`);

console.log("Contact function tests");
let r = await run(req(payload()));
assert.equal(r.status, 200); assert.equal(r.body.ok, true); assert.equal(r.body.id, "email_456");
const m = sent[0];
assert.deepEqual(m.to, ["dhiaouni@consulting-cdo.com"]); assert.equal(m.reply_to, "camille@exemple.fr");
for (const s of ["Camille", "Martin", "Paie & Social, Finance & Contrôle de gestion", "Par email", "externaliser la paie"]) assert.ok(m.text.includes(s), s);
assert.ok(m.subject.includes("Camille Martin")); ok("valid email request (2 services) → email with name, service, description, reply-to");

sent = []; await run(req(payload({ ...base, firstName: "<img src=x onerror=1>" })));
assert.ok(!sent[0].html.includes("<img src=x")); ok("HTML is escaped");

for (const [field, value, code] of [["firstName", "", "required"], ["lastName", "", "required"], ["services", [], "services"], ["services", ["audit"], "option"], ["services", "paie", "services"], ["description", "trop court", "minlength"], ["email", "", "required"], ["email", "pas-un-email", "email"], ["consentPrivacy", false, "consentPrivacy"]]) {
  r = await run(req(payload({ ...base, [field]: value })));
  assert.equal(r.status, 422, field); assert.equal(r.body.errors[field], code, field);
}
ok("missing/invalid fields rejected (422) with field codes");

r = await run(req(payload({ ...base, contactMethod: "whatsapp", email: "" })));
assert.equal(r.status, 422); assert.equal(r.body.errors.contactMethod, "option"); ok("WhatsApp choice is never sent by the server");
assert.deepEqual(validateContact({ ...base, contactMethod: "whatsapp", email: "" }), {}); ok("client schema: email optional when WhatsApp is chosen");
assert.ok(contactText({ ...base, contactMethod: "whatsapp", email: "" }, "en").includes("Payroll & HR Administration")); ok("WhatsApp prefill text is bilingual");

sent = []; r = await run(req(payload(base, { hp: "bot" }))); assert.equal(r.status, 400); assert.equal(sent.length, 0); ok("honeypot blocks");
r = await run(req(payload(base, { elapsedMs: 500 }))); assert.equal(r.body.code, "too_fast"); ok("too-fast submissions blocked");
r = await run(req(payload(), { origin: "https://evil.example" }), { ...env, ALLOWED_ORIGINS: "https://consulting-cdo.com" }); assert.equal(r.status, 403); ok("foreign origin blocked when configured");
r = await run(req(payload()), {}); assert.equal(r.status, 503); assert.equal(r.body.code, "not_configured"); ok("no API key → 503 not_configured (never fake success)");
providerStatus = 500; r = await run(req(payload())); assert.equal(r.status, 502); assert.equal(r.body.ok, false); providerStatus = 200; ok("provider error → 502, no success");
r = await run(new Request("https://consulting-cdo.com/api/contact", { method: "POST", headers: { "content-type": "text/plain", origin: "https://consulting-cdo.com" }, body: "x" })); assert.equal(r.status, 415); ok("non-JSON rejected");
r = await run(req(payload(), { origin: "https://evil.example" })); assert.equal(r.status, 403); ok("foreign origin blocked by default");
let c2 = 0; r = { status: 0 };
for (let k = 0; k < 6; k++) r = await run(req(payload()), { ...env, FORM_LIMITER: { limit: async () => ({ success: ++c2 <= 5 }) } });
assert.equal(r.status, 429); ok("rate limit → 429");
const g = await onRequest({ request: new Request("https://consulting-cdo.com/api/contact") }); assert.equal(g.status, 405); ok("GET → 405");
console.log(`All ${n} contact tests passed.`);
