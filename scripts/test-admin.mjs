// Tests for the leads database, the delivery rules and the admin dashboard (Cloudflare Access).
// D1 is replaced by Node's SQLite (scripts/d1-shim.mjs); Resend and the Access certificate
// endpoint are mocked. A real RSA key pair signs the test tokens.
import assert from "node:assert/strict";
import { createD1 } from "./d1-shim.mjs";
import worker from "../worker/index.js";
import { onRequestPost as inquiryPost } from "../functions/api/inquiry.js";
import { onRequestPost as contactPost } from "../functions/api/contact.js";
import { handleAdmin } from "../worker/admin.js";
import { APP_JS } from "../worker/admin-assets.js";
import { purgeOld, toCsv } from "../shared/leads-store.js";
import { _setEmailMessageClass } from "../shared/deliver.js";

let n = 0; const ok = m => console.log(`  ✓ ${++n}. ${m}`);
const O = "https://cdo.example";
const TEAM = "https://cdo-team.cloudflareaccess.com";
const AUD = "aud-tag-123";

// ---- mocks -------------------------------------------------------------------------
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const other = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", publicKey)), kid: "k1", alg: "RS256" };
let resendStatus = 200, resendCalls = 0;
let lastMail = null;
globalThis.fetch = async (url, init) => {
  if (url === `${TEAM}/cdn-cgi/access/certs`) return new Response(JSON.stringify({ keys: [jwk] }));
  if (url === "https://api.resend.com/emails") { resendCalls++; lastMail = JSON.parse(init.body); return new Response(JSON.stringify(resendStatus === 200 ? { id: "em_1" } : { message: "x" }), { status: resendStatus }); }
  throw new Error("unexpected fetch " + url);
};
const b64u = b => Buffer.from(b).toString("base64url");
async function token(claims = {}, key = privateKey, kid = "k1") {
  const t = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "RS256", kid, typ: "JWT" }));
  const p = b64u(JSON.stringify({ aud: [AUD], iss: TEAM, email: "Dhia@Example.com", exp: t + 600, iat: t, ...claims }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(sig)}`;
}

// ---- delivery ----------------------------------------------------------------------
console.log("Leads & admin tests");
const DB = createD1();
const inquiry = {
  fullName: "Camille Martin", company: "Exemple SAS", email: "camille@exemple.fr", phone: "+33 6 12 34 56 78", country: "FR", website: "",
  legalForm: "SAS", sector: "services", companySize: "10-49", employeeCount: 25, currentSoftware: "Sage", departments: ["compta"],
  comptaSupport: ["tenue"], comptaVolume: "200-500", comptaSoftware: "", comptaVat: "oui", comptaRecurrence: "recurrent",
  description: "Nous cherchons un partenaire pour externaliser la comptabilité.", startDate: "asap", engagementType: "recurrent",
  contactMethod: "email", language: "fr", consentPrivacy: true,
};
const contact = { firstName: "=HYPERLINK(1)", lastName: "Durand", services: ["paie"], description: "Nous souhaitons externaliser la paie de 12 salariés.", contactMethod: "email", email: "jean@exemple.fr", consentPrivacy: true };
const post = (path, data, elapsedMs) => new Request(O + path, { method: "POST", headers: { "content-type": "application/json", origin: O }, body: JSON.stringify({ data, hp: "", elapsedMs, page: path, siteLang: "fr" }) });
const call = async (fn, r, env) => { const res = await fn({ request: r, env }); return { status: res.status, body: await res.json() }; };

let r = await call(inquiryPost, post("/demande/", inquiry, 60000), { DB });
assert.equal(r.status, 200); assert.equal(r.body.stored, true); assert.equal(r.body.emailed, false); assert.equal(resendCalls, 0);
const firstId = r.body.id;
let row = await DB.prepare("SELECT * FROM leads WHERE id = ?").bind(firstId).first();
assert.equal(row.name, "Camille Martin"); assert.equal(row.email_status, "not_sent"); assert.ok(row.summary.includes("Exemple SAS")); assert.equal(row.form, "inquiry");
assert.equal(r.body.ref, `CDO-${new Date().toISOString().slice(0, 4)}-0001`);
ok("database only (email not set up) → stored with reference, reported as received");

r = await call(contactPost, post("/contact/", contact, 20000), { DB, RESEND_API_KEY: "re_x", MAIL_FROM: "a@b.c" });
assert.equal(r.status, 200); assert.equal(r.body.stored, true); assert.equal(r.body.emailed, true);
row = await DB.prepare("SELECT * FROM leads WHERE id = ?").bind(r.body.id).first();
assert.equal(row.email_status, "sent"); assert.equal(row.form, "contact"); assert.equal(row.services, "Paie & Social");
const year = new Date().toISOString().slice(0, 4);
assert.match(r.body.ref, new RegExp(`^CDO-${year}-0002$`)); assert.equal(row.ref, r.body.ref);
assert.ok(lastMail.subject.startsWith(`[${r.body.ref}] `)); assert.ok(lastMail.html.includes(`Référence ${r.body.ref}`));
ok("database + email → stored and emailed; reference CDO-YYYY-NNNN in subject and body");

resendStatus = 500;
r = await call(contactPost, post("/contact/", { ...contact, firstName: "Léa" }, 20000), { DB, RESEND_API_KEY: "re_x", MAIL_FROM: "a@b.c" });
assert.equal(r.status, 200); assert.equal(r.body.emailed, false);
row = await DB.prepare("SELECT email_status FROM leads WHERE id = ?").bind(r.body.id).first();
assert.equal(row.email_status, "failed"); ok("email fails but database stores → success, marked 'email failed'");

const brokenDB = { prepare() { throw new Error("db down"); }, batch: async () => { throw new Error("db down"); } };
const errLog = console.error; console.error = () => {};
r = await call(contactPost, post("/contact/", contact, 20000), { DB: brokenDB, RESEND_API_KEY: "re_x", MAIL_FROM: "a@b.c" });
assert.equal(r.status, 502); assert.equal(r.body.ok, false); ok("email AND database both fail → error, never a fake success");
resendStatus = 200;
r = await call(contactPost, post("/contact/", contact, 20000), { DB: brokenDB, RESEND_API_KEY: "re_x", MAIL_FROM: "a@b.c" });
console.error = errLog;
assert.equal(r.status, 200); assert.equal(r.body.stored, false); assert.equal(r.body.emailed, true); ok("database down but email sent → success (emailed only)");
r = await call(contactPost, post("/contact/", contact, 20000), {});
assert.equal(r.status, 503); assert.equal(r.body.code, "not_configured"); ok("neither configured → 503 not_configured");

// Cloudflare Email (send_email binding "MAILER"): preferred over Resend when MAIL_TO is set.
class FakeEmailMessage { constructor(from, to, raw) { Object.assign(this, { from, to, raw }); } }
_setEmailMessageClass(FakeEmailMessage);
const sent = [];
const DB2 = createD1(); // separate database: the admin tests below count the leads above
let mailerFails = false;
const MAILER = { async send(msg) { if (mailerFails) throw new Error("destination address not verified"); sent.push(msg); } };
const before = resendCalls;
r = await call(contactPost, post("/contact/", { ...contact, firstName: "Zoé" }, 20000), { DB: DB2, MAILER, MAIL_TO: "owner@example.com", RESEND_API_KEY: "re_x", MAIL_FROM: "a@b.c" });
assert.equal(r.status, 200); assert.equal(r.body.emailed, true); assert.equal(resendCalls, before);
assert.equal(sent.length, 1); assert.equal(sent[0].from, "site@consulting-cdo.com"); assert.equal(sent[0].to, "owner@example.com");
const mimeRaw = sent[0].raw;
assert.match(mimeRaw, /^From: Site CDO Consulting <site@consulting-cdo\.com>\r\n/); assert.match(mimeRaw, /\r\nReply-To: <jean@exemple\.fr>\r\n/);
assert.match(mimeRaw, /\r\nSubject: =\?UTF-8\?B\?/); assert.match(mimeRaw, /multipart\/alternative/);
const subj = mimeRaw.match(/\r\nSubject: ([\s\S]*?)\r\n(?! )/)[1].split(/\r\n /).map(w => Buffer.from(w.slice(10, -2), "base64").toString("utf8")).join("");
assert.ok(subj.startsWith(`[${r.body.ref}] `), subj); assert.ok(subj.includes("Zoé"));
const htmlPart = mimeRaw.split("Content-Type: text/html; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n")[1].split("\r\n--")[0];
assert.ok(Buffer.from(htmlPart.replace(/\r\n/g, ""), "base64").toString("utf8").includes(`Référence ${r.body.ref}`));
row = await DB2.prepare("SELECT email_status FROM leads WHERE id = ?").bind(r.body.id).first();
assert.equal(row.email_status, "sent");
ok("Cloudflare Email: MIME message with encoded subject, reply-to and reference; marked 'sent'");
r = await call(contactPost, post("/contact/", { ...contact, email: "x@y.z\r\nBcc: evil@x.y" }, 20000), { DB: DB2, MAILER, MAIL_TO: "owner@example.com" });
if (r.status === 200) assert.ok(!/\r\nBcc:/i.test(sent.at(-1).raw));
mailerFails = true; console.error = () => {};
r = await call(contactPost, post("/contact/", { ...contact, firstName: "Inès" }, 20000), { DB: DB2, MAILER, MAIL_TO: "owner@example.com" });
console.error = errLog; mailerFails = false;
assert.equal(r.status, 200); assert.equal(r.body.emailed, false);
row = await DB2.prepare("SELECT email_status FROM leads WHERE id = ?").bind(r.body.id).first();
assert.equal(row.email_status, "failed"); ok("Cloudflare Email refused → stored, marked 'email failed', no header injection");

// ---- admin access ------------------------------------------------------------------
const env = { DB, ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ASSETS: { fetch: () => { throw new Error("assets must not be reached"); } } };
const adm = async (path, { tok, method = "GET", body, origin, e = env } = {}) => {
  const headers = {};
  if (tok) headers["cf-access-jwt-assertion"] = tok;
  if (body) headers["content-type"] = "application/json";
  if (origin) headers.origin = origin;
  return worker.fetch(new Request(O + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), e, {});
};

let res = await adm("/admin/", { e: { DB } });
assert.equal(res.status, 503); assert.ok((await res.text()).includes("non activé"));
res = await adm("/api/admin/leads", { e: { DB } });
assert.equal(res.status, 503); ok("Access not configured → admin closed (fails closed)");

res = await adm("/admin/"); assert.equal(res.status, 403);
res = await adm("/admin/app.js"); assert.equal(res.status, 403);
res = await adm("/api/admin/leads"); assert.equal(res.status, 401); ok("no token → page, script and API refused");

for (const [why, tok] of [
  ["wrong audience", await token({ aud: ["other"] })],
  ["wrong issuer", await token({ iss: "https://evil.cloudflareaccess.com" })],
  ["expired", await token({ exp: Math.floor(Date.now() / 1000) - 5 })],
  ["signed by another key", await token({}, other.privateKey)],
  ["unknown key id", await token({}, privateKey, "nope")],
  ["no email", await token({ email: "" })],
  ["garbage", "a.b.c"],
]) { res = await adm("/api/admin/leads", { tok }); assert.equal(res.status, 401, why); }
ok("forged, expired, wrong-audience and wrong-issuer tokens refused");

res = await adm("/api/admin/leads", { tok: await token(), e: { ...env, ADMIN_EMAILS: "someone@else.com" } });
assert.equal(res.status, 401);
res = await adm("/api/admin/me", { tok: await token(), e: { ...env, ADMIN_EMAILS: " dhia@example.com " } });
assert.equal(res.status, 200); assert.equal((await res.json()).email, "dhia@example.com"); ok("ADMIN_EMAILS allow-list enforced (case-insensitive)");

const T = await token();
res = await adm("/admin/", { tok: T });
assert.equal(res.status, 200); assert.ok(res.headers.get("content-security-policy").includes("script-src 'self'")); assert.equal(res.headers.get("x-robots-tag"), "noindex, nofollow");
assert.ok((await res.text()).includes("/admin/app.js"));
res = await adm("/admin", { tok: T }); assert.equal(res.status, 301);
const cookieReq = new Request(O + "/api/admin/me", { headers: { cookie: `x=1; CF_Authorization=${T}` } });
assert.equal((await handleAdmin(cookieReq, env)).status, 200); ok("valid token (header or cookie) → dashboard with strict CSP, noindex");
assert.doesNotThrow(() => new Function(APP_JS)); ok("dashboard script is valid JavaScript");

res = await adm("/api/admin/leads", { tok: T });
let out = await res.json();
assert.equal(out.items.length, 3); assert.equal(out.counts.new, 3); assert.ok(!("summary" in out.items[0])); ok("list returns leads with counts (no full text in list)");
res = await adm("/api/admin/leads?q=" + encodeURIComponent("Exemple SAS"), { tok: T });
assert.equal((await res.json()).items.length, 1);
res = await adm("/api/admin/leads?q=%25", { tok: T });
assert.equal((await res.json()).items.length, 0); ok("search works and treats % literally");
res = await adm("/api/admin/leads?form=inquiry", { tok: T });
assert.equal((await res.json()).items.length, 1); ok("filter by form");

res = await adm(`/api/admin/leads/${firstId}`, { tok: T, method: "PATCH", body: { status: "won" }, origin: "https://evil.example" });
assert.equal(res.status, 403);
res = await adm(`/api/admin/leads/${firstId}`, { tok: T, method: "PATCH", body: { status: "won" } });
assert.equal(res.status, 403); ok("changes from another site (or without origin) refused");
res = await adm(`/api/admin/leads/${firstId}`, { tok: T, method: "PATCH", body: { status: "hacked" }, origin: O });
assert.equal(res.status, 422);
res = await adm(`/api/admin/leads/${firstId}`, { tok: T, method: "PATCH", body: { status: "in_progress", note: "Rappeler lundi" }, origin: O });
assert.equal(res.status, 200);
out = await (await adm(`/api/admin/leads/${firstId}`, { tok: T })).json();
assert.equal(out.lead.status, "in_progress"); assert.equal(out.lead.note, "Rappeler lundi");
res = await adm("/api/admin/leads?status=in_progress", { tok: T });
assert.equal((await res.json()).items.length, 1); ok("status and note update; invalid status refused; status filter");

res = await adm("/api/admin/export.csv", { tok: T });
const raw = new Uint8Array(await res.arrayBuffer());
const csv = new TextDecoder("utf-8", { ignoreBOM: true }).decode(raw);
assert.ok(res.headers.get("content-disposition").includes("cdo-demandes-")); assert.ok(csv.startsWith("﻿"));
assert.ok(csv.includes(`"'=HYPERLINK(1) Durand"`)); assert.ok(!/;"=/.test(csv)); ok("CSV export, spreadsheet formulas neutralised");
assert.ok(toCsv([{ name: '"q"' }]).includes('"""q"""')); ok("CSV quotes escaped");

res = await adm(`/api/admin/leads/${firstId}`, { tok: T, method: "DELETE", origin: O });
assert.equal(res.status, 200);
res = await adm(`/api/admin/leads/${firstId}`, { tok: T });
assert.equal(res.status, 404); ok("delete is permanent");
res = await adm("/api/admin/leads/not-an-id", { tok: T }); assert.equal(res.status, 404); ok("malformed ids rejected");

res = await adm("/api/admin/me", { tok: T, e: { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD } });
assert.equal((await res.json()).db, false);
res = await adm("/api/admin/leads", { tok: T, e: { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD } });
assert.equal(res.status, 503); ok("missing database binding reported clearly");

// ---- alerts and health ----
{
  const hooks = [];
  const prev = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (url === "https://hooks.example/alert") { hooks.push(JSON.parse(init.body)); return new Response("ok"); }
    return prev(url, init);
  };
  resendStatus = 500;
  const quiet = console.error; console.error = () => {};
  const rr = await call(contactPost, post("/contact/", contact, 20000), { DB, RESEND_API_KEY: "re_x", MAIL_FROM: "a@b.c", ALERT_WEBHOOK_URL: "https://hooks.example/alert" });
  console.error = quiet;
  resendStatus = 200;
  assert.equal(rr.status, 200); assert.equal(hooks.length, 1);
  assert.ok(hooks[0].text.includes(rr.body.ref)); assert.ok(!hooks[0].text.includes("jean@exemple.fr")); assert.ok(!hooks[0].text.includes("Durand"));
  ok("failed email → webhook alert with the reference and no personal data");
  const lst = await (await adm("/api/admin/leads", { tok: T })).json();
  assert.ok(lst.emailFailedNew >= 1); ok("dashboard reports new requests whose email failed");
  const qlog = console.log; console.log = () => {};
  await worker.scheduled({}, { DB, ALERT_WEBHOOK_URL: "https://hooks.example/alert" }, {});
  console.log = qlog;
  assert.equal(hooks.length, 2); assert.match(hooks[1].text, /24 h/); ok("daily job re-alerts about failed emails");
  globalThis.fetch = prev;
  let h = await worker.fetch(new Request(O + "/api/health"), { DB }, {});
  assert.equal(h.status, 200); assert.deepEqual(await h.json(), { ok: true });
  h = await worker.fetch(new Request(O + "/api/health"), { DB: brokenDB }, {});
  assert.equal(h.status, 503); ok("/api/health: 200 when healthy, 503 when the database fails");
}

// ---- upgrade of a database created before reference numbers existed ----
{
  const old = createD1();
  await old.prepare(`CREATE TABLE leads (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, form TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', services TEXT NOT NULL DEFAULT '', contact_method TEXT NOT NULL DEFAULT '', site_lang TEXT NOT NULL DEFAULT 'fr', page TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '', data TEXT NOT NULL DEFAULT '{}', email_status TEXT NOT NULL DEFAULT 'not_sent', note TEXT NOT NULL DEFAULT '')`).run();
  await old.prepare("INSERT INTO leads (id, created_at, updated_at, form) VALUES ('11111111-1111-1111-1111-111111111111', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', 'contact')").run();
  const rr = await call(contactPost, post("/contact/", contact, 20000), { DB: old });
  assert.equal(rr.status, 200); assert.match(rr.body.ref, /^CDO-\d{4}-0001$/);
  const res2 = await worker.fetch(new Request(O + "/api/admin/leads?q=" + rr.body.ref, { headers: { "cf-access-jwt-assertion": await token() } }), { ...env, DB: old }, {});
  const o2 = await res2.json(); assert.equal(o2.items.length, 1); assert.equal(o2.items[0].ref, rr.body.ref);
  ok("existing database upgraded in place (ref column added, old rows kept); search by reference");
}

// ---- retention ---------------------------------------------------------------------
await DB.prepare("UPDATE leads SET updated_at = ? WHERE name = 'Léa Durand'").bind(new Date(Date.now() - 1100 * 86400_000).toISOString()).run();
assert.equal(await purgeOld(DB), 1);
assert.equal((await DB.prepare("SELECT COUNT(*) AS c FROM leads").first()).c, 2);
const logs = []; const log = console.log; console.log = (...a) => logs.push(a.join(" "));
await worker.scheduled({}, { DB, RETENTION_DAYS: "1" }, {});
console.log = log;
assert.equal((await DB.prepare("SELECT COUNT(*) AS c FROM leads").first()).c, 2); // all recent
assert.ok(logs.some(l => l.includes("leads_purged 0"))); ok("leads untouched for 3 years are purged; daily job runs");

console.log(`All ${n} leads & admin tests passed.`);
