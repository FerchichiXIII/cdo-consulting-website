// Local preview server: serves dist/ and runs functions/api/{inquiry,contact}.js like Cloudflare Pages would.
// Env vars are read from .dev.vars (same format as Wrangler). Usage: npm run dev
// The leads database is a local SQLite file (.wrangler/dev-leads.sqlite, git-ignored) and the
// admin dashboard (/admin/) is open WITHOUT Cloudflare Access here — local preview only.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import * as inquiryFn from "../functions/api/inquiry.js";
import * as contactFn from "../functions/api/contact.js";
import { handleAdmin, isAdminPath } from "../worker/admin.js";
import { createD1 } from "./d1-shim.mjs";
import { mkdirSync } from "node:fs";
const API = { "/api/inquiry": inquiryFn, "/api/contact": contactFn };

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const PORT = Number(process.env.PORT || 8788);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json", ".json": "application/json" };

const env = {};
try {
  for (const line of (await readFile(join(ROOT, ".dev.vars"), "utf8")).split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m) env[m[1]] = m[2];
  }
} catch { /* no .dev.vars: email sending stays "not configured" */ }
mkdirSync(join(ROOT, ".wrangler"), { recursive: true });
env.DB = createD1(join(ROOT, ".wrangler", "dev-leads.sqlite"));
const localAdmin = async () => ({ email: "local-preview@localhost" });

// Apply the site-wide "/*" block of _headers (security headers, CSP) like Cloudflare does,
// so Content-Security-Policy problems show up in the local preview too. HSTS is skipped on http.
const SITE_HEADERS = {};
try {
  const block = (await readFile(join(DIST, "_headers"), "utf8")).split(/\n(?=\S)/).find(b => b.startsWith("/*\n")) || "";
  for (const line of block.split("\n").slice(1)) {
    const m = line.match(/^\s+([\w-]+):\s*(.+)$/);
    if (m && m[1] !== "Strict-Transport-Security") SITE_HEADERS[m[1]] = m[2].replace(/;?\s*upgrade-insecure-requests/, "");
  }
} catch { /* not built yet */ }

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (isAdminPath(url.pathname)) {
    const body = await new Promise(r => { let d = ""; req.on("data", c => (d += c)); req.on("end", () => r(d)); });
    const request = new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
    const out = await handleAdmin(request, env, localAdmin);
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
    return;
  }
  if (API[url.pathname]) {
    const fn = API[url.pathname];
    const body = await new Promise(r => { let d = ""; req.on("data", c => (d += c)); req.on("end", () => r(d)); });
    const request = new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
    const handler = req.method === "POST" ? fn.onRequestPost : fn.onRequest;
    const out = await handler({ request, env });
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(await out.text());
    console.log(req.method, url.pathname, out.status);
    return;
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(DIST, p);
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); } catch { /* fallthrough */ }
  try {
    const data = await readFile(file);
    res.writeHead(200, { ...SITE_HEADERS, "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": TYPES[".html"] });
    res.end(await readFile(join(DIST, "404.html")));
  }
}).listen(PORT, () => console.log(`CDO preview on http://localhost:${PORT}  (email ${env.RESEND_API_KEY ? "configured" : "NOT configured"})`));
