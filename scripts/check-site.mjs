// Static checks on dist/: internal links & anchors, metadata (incl. title/description length), hreflang, forbidden content.
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const files = (await readdir(DIST, { recursive: true })).filter(f => f.endsWith(".html"));
const pages = {};
for (const f of files) pages["/" + f.replace(/index\.html$/, "")] = await readFile(join(DIST, f), "utf8");
const problems = [];
const exists = async p => { try { const s = await stat(join(DIST, p)); return s.isDirectory() ? !!(await stat(join(DIST, p, "index.html"))) : true; } catch { return false; } };
const FORBIDDEN = [/SAAMP/i, /1\s?500\s?€/, /dhiaouni\.cdo@gmail/i, /\bvisa\b/i, /lorem ipsum/i, /expert-comptable inscrit à l’Ordre(?! en France)(?=[^.]*\bnous sommes\b)/i];

for (const [path, html] of Object.entries(pages)) {
  const need = [/<title>[^<]{10,}<\/title>/, /<meta name="description" content="[^"]{50,}"/, /<link rel="canonical"/, /<meta property="og:image"/, /<h1[ >]/];
  if (path !== "/404.html") need.forEach(re => { if (!re.test(html)) problems.push(`${path}: missing ${re}`); });
  if (path !== "/404.html" && !/hreflang="en"/.test(html)) problems.push(`${path}: missing hreflang`);
  if ((html.match(/<h1[ >]/g) || []).length > 1) problems.push(`${path}: more than one h1`);
  // Search-result lengths: Google shows about 60 characters of a title and 155–160 of a description.
  const unesc = t => t.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const title = unesc((html.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  const desc = unesc((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
  if (title.length > 60) problems.push(`${path}: title too long (${title.length} > 60)`);
  if (desc.length > 160) problems.push(`${path}: description too long (${desc.length} > 160)`);
  for (const re of FORBIDDEN) if (re.test(html.replace(/<script type="application\/ld\+json">.*?<\/script>/gs, ""))) problems.push(`${path}: forbidden content ${re}`);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const m of html.matchAll(/\shref="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, "&");
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    if (href.startsWith("#")) { if (href.length > 1 && !ids.has(href.slice(1))) problems.push(`${path}: broken anchor ${href}`); continue; }
    const [p, hash] = href.split("#"); const clean = p.split("?")[0];
    if (!(await exists(clean))) { problems.push(`${path}: broken link ${href}`); continue; }
    if (hash && clean.endsWith("/")) {
      const target = pages[clean] || "";
      if (!new RegExp(`\\sid="${hash}"`).test(target)) problems.push(`${path}: broken anchor ${href}`);
    }
  }
  for (const m of html.matchAll(/<img [^>]*>/g)) if (!/alt=/.test(m[0])) problems.push(`${path}: img without alt`);
  for (const m of html.matchAll(/target="_blank"(?![^>]*rel="noopener)/g)) problems.push(`${path}: target=_blank without rel=noopener`);
}
for (const f of ["sitemap.xml", "robots.txt", "_headers", "_redirects", "favicon.ico", "assets/img/og-fr.png", "assets/img/og-en.png", "assets/js/form-schema.js", "assets/js/site-config.js"]) if (!(await exists(f))) problems.push(`missing ${f}`);
const sitemap = await readFile(join(DIST, "sitemap.xml"), "utf8");
const locs = (sitemap.match(/<loc>/g) || []).length;
if (locs !== Object.keys(pages).length - 1) problems.push(`sitemap has ${locs} urls, expected ${Object.keys(pages).length - 1}`);
const cfg = await readFile(join(DIST, "assets/js/site-config.js"), "utf8");
if (/re_[A-Za-z0-9]{8,}|RESEND|SECRET/i.test(cfg)) problems.push("secret-like value in public config");

if (problems.length) { console.error("Site check FAILED:\n" + problems.map(p => "  ✗ " + p).join("\n")); process.exit(1); }
console.log(`Site check passed: ${Object.keys(pages).length} pages, links/anchors/metadata/hreflang OK, sitemap ${locs} URLs, no forbidden content.`);
