// Tests for functions/api/inquiry.js. The Resend HTTP API is mocked: these tests check our
// validation, payload and error handling — not real delivery (that needs a live API key).
import assert from "node:assert/strict";
import { onRequestPost, onRequest } from "../functions/api/inquiry.js";
import { summaryText } from "../shared/form-schema.js";

const base = {
  fullName: "Camille Martin", company: "Exemple SAS", email: "camille@exemple.fr", phone: "+33 6 12 34 56 78", country: "FR", website: "",
  legalForm: "SAS", sector: "services", companySize: "10-49", employeeCount: 25, currentSoftware: "Sage",
  departments: ["compta", "paie", "finance", "consulting"],
  comptaSupport: ["tenue", "revision"], comptaVolume: "200-500", comptaSoftware: "", comptaVat: "oui", comptaRecurrence: "recurrent",
  paieEmployees: 25, paieSoftware: "Silae", paieMonthly: "oui", paieDsn: "oui", paieRecurrence: "recurrent",
  financeNeeds: ["reporting", "tresorerie"], financeTools: "Excel",
  consultType: ["bp"], consultObjective: "Préparer une levée de fonds pour 2027.", consultTimeline: "1-3m", consultStatus: "preparation",
  description: "Nous cherchons un partenaire pour externaliser la comptabilité et la paie.", startDate: "asap", engagementType: "recurrent",
  contactMethod: "email", language: "fr", consentPrivacy: true,
};
const env = { RESEND_API_KEY: "re_test", MAIL_FROM: "CDO <site@consulting-cdo.com>" };
const req = (body, headers = {}) => new Request("https://consulting-cdo.com/api/inquiry", {
  method: "POST", headers: { "content-type": "application/json", origin: "https://consulting-cdo.com", ...headers }, body: JSON.stringify(body),
});
const payload = (data = base, extra = {}) => ({ data, hp: "", elapsedMs: 60000, page: "/demande/", siteLang: "fr", ...extra });

let sent = [];
let providerStatus = 200;
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://api.resend.com/emails");
  sent.push(JSON.parse(init.body));
  return new Response(JSON.stringify(providerStatus === 200 ? { id: "email_123" } : { message: "fail" }), { status: providerStatus });
};
const run = async (r, e = env) => { const res = await onRequestPost({ request: r, env: e }); return { status: res.status, body: await res.json() }; };
let n = 0; const ok = m => console.log(`  ✓ ${++n}. ${m}`);

console.log("Inquiry function tests");
// 1–4 department combinations
for (const deps of [["compta"], ["compta", "paie"], ["compta", "paie", "finance"], ["compta", "paie", "finance", "consulting"]]) {
  sent = [];
  const r = await run(req(payload({ ...base, departments: deps })));
  assert.equal(r.status, 200); assert.equal(r.body.ok, true); assert.equal(sent.length, 1);
  const m = sent[0];
  assert.deepEqual(m.to, ["dhiaouni@consulting-cdo.com"]); assert.equal(m.reply_to, "camille@exemple.fr");
  for (const label of ["Comptabilité & Fiscalité", "Paie & Social", "Finance & Contrôle de gestion", "Consulting & Stratégie"]) {
    const shouldBe = deps.includes({ "Comptabilité & Fiscalité": "compta", "Paie & Social": "paie", "Finance & Contrôle de gestion": "finance", "Consulting & Stratégie": "consulting" }[label]);
    assert.equal(m.text.includes(`== ${label} ==`), shouldBe, `${label} section presence for ${deps}`);
  }
  assert.ok(m.text.includes("Camille Martin") && m.html.includes("Exemple SAS"));
  ok(`${deps.length} department(s) → complete email to dhiaouni@consulting-cdo.com`);
}
// Escaping
sent = [];
await run(req(payload({ ...base, company: "<script>alert(1)</script>" })));
assert.ok(!sent[0].html.includes("<script>alert")); ok("HTML in answers is escaped");
// Unknown fields dropped
sent = [];
await run(req(payload({ ...base, evil: "x".repeat(50) })));
assert.ok(!sent[0].text.includes("xxxxx")); ok("unknown fields are ignored");
// Validation
let r = await run(req(payload({ ...base, email: "pas-un-email" })));
assert.equal(r.status, 422); assert.equal(r.body.errors.email, "email"); ok("invalid email rejected (422)");
r = await run(req(payload({ ...base, departments: [] })));
assert.equal(r.status, 422); ok("no department rejected");
r = await run(req(payload({ ...base, consentPrivacy: false })));
assert.equal(r.status, 422); ok("missing consent rejected");
r = await run(req(payload({ ...base, departments: ["paie"], paieEmployees: "" })));
assert.equal(r.status, 422); assert.ok(r.body.errors.paieEmployees); ok("missing department answer rejected");
r = await run(req(payload({ ...base, departments: ["compta"], paieEmployees: "" })));
assert.equal(r.status, 200); ok("unselected department fields are not required");
// Anti-spam
r = await run(req(payload(base, { hp: "bot" }))); assert.equal(r.status, 400); ok("honeypot blocks bots");
r = await run(req(payload(base, { elapsedMs: 500 }))); assert.equal(r.status, 400); assert.equal(r.body.code, "too_fast"); ok("too-fast submissions blocked");
r = await run(req(payload(base), { origin: "https://evil.example" }), { ...env, ALLOWED_ORIGINS: "https://consulting-cdo.com" });
assert.equal(r.status, 403); ok("foreign origin blocked when ALLOWED_ORIGINS is set");
// Never fake success
r = await run(req(payload()), {}); assert.equal(r.status, 503); assert.equal(r.body.ok, false); assert.equal(r.body.code, "not_configured"); ok("no API key → 503 not_configured (no fake success)");
providerStatus = 500; r = await run(req(payload())); assert.equal(r.status, 502); assert.equal(r.body.ok, false); providerStatus = 200; ok("provider error → 502, not success");
const bad = new Request("https://consulting-cdo.com/api/inquiry", { method: "POST", headers: { "content-type": "application/json", origin: "https://consulting-cdo.com" }, body: "{not json" });
r = await run(bad); assert.equal(r.status, 400); ok("malformed JSON → 400");
// Same-origin default (no ALLOWED_ORIGINS): other origins and missing Origin are refused
r = await run(req(payload(base), { origin: "https://evil.example" })); assert.equal(r.status, 403); ok("foreign origin blocked by default (same-origin rule)");
r = await run(new Request("https://consulting-cdo.com/api/inquiry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload()) })); assert.equal(r.status, 403); ok("request without Origin header blocked");
// Rate limit binding
let calls = 0; const limiter = { limit: async ({ key }) => ({ success: ++calls <= 5 && key === "203.0.113.7" }) };
sent = [];
for (let k = 0; k < 5; k++) { r = await run(req(payload(), { "cf-connecting-ip": "203.0.113.7" }), { ...env, FORM_LIMITER: limiter }); assert.equal(r.status, 200); }
r = await run(req(payload(), { "cf-connecting-ip": "203.0.113.7" }), { ...env, FORM_LIMITER: limiter }); assert.equal(r.status, 429); assert.equal(r.body.code, "rate_limited"); assert.equal(sent.length, 5);
ok("6th submission in a minute from the same IP → 429, no email sent");
r = await run(req(payload()), { ...env, FORM_LIMITER: { limit: async () => { throw new Error("down"); } } }); assert.equal(r.status, 200); ok("limiter failure never blocks a real visitor");
const get = await onRequest({ request: new Request("https://x/api/inquiry") }); assert.equal(get.status, 405); ok("GET → 405");
// WhatsApp summary contains every selected department and answer
const wa = summaryText(base, "fr");
for (const s of ["Comptabilité & Fiscalité", "Paie & Social", "Finance & Contrôle de gestion", "Consulting & Stratégie", "Préparer une levée de fonds", "Silae"]) assert.ok(wa.includes(s), s);
ok("WhatsApp summary includes all departments and answers");
console.log(`All ${n} function tests passed.`);
