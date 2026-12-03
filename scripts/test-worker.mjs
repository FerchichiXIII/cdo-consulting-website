// Tests for worker/index.js: /api/* is routed to the form handlers, everything else to static assets.
import assert from "node:assert/strict";
import worker from "../worker/index.js";

let n = 0; const ok = m => console.log(`  ✓ ${++n}. ${m}`);
const assetsHits = [];
const env = { ASSETS: { fetch: async req => { assetsHits.push(new URL(req.url).pathname); return new Response("<html>asset</html>", { headers: { "content-type": "text/html" } }); } } };
const O = "https://cdo-consulting-website.dhiaouni-cdo.workers.dev";

console.log("Worker routing tests");
let r = await worker.fetch(new Request(O + "/contact/"), env, {});
assert.equal(r.status, 200); assert.deepEqual(assetsHits, ["/contact/"]); ok("pages are served from static assets");

r = await worker.fetch(new Request(O + "/api/contact"), env, {});
assert.equal(r.status, 405); assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.equal(r.headers.get("x-robots-tag"), "noindex"); ok("GET /api/contact → 405 JSON with security headers");

r = await worker.fetch(new Request(O + "/api/inquiry", { method: "POST", headers: { "content-type": "application/json", origin: O }, body: JSON.stringify({ data: {}, hp: "bot", elapsedMs: 9000 }) }), env, {});
assert.equal(r.status, 400); assert.equal((await r.json()).code, "spam"); ok("POST /api/inquiry reaches the inquiry handler");

r = await worker.fetch(new Request(O + "/api/contact", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}" }), env, {});
assert.equal(r.status, 403); ok("POST /api/contact from another site → 403");

r = await worker.fetch(new Request(O + "/api/unknown"), env, {});
assert.equal(r.status, 404); assert.equal((await r.json()).code, "not_found"); ok("unknown /api/* → JSON 404, not an HTML page");
assert.equal(assetsHits.length, 1);
console.log(`All ${n} worker tests passed.`);
