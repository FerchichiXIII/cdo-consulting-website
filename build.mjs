// Static site generator — no dependencies. Usage: node build.mjs
import { mkdir, writeFile, readFile, cp, rm, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./src/config.mjs";
import { services } from "./src/content/services.mjs";
import { ROUTES, abs, logo } from "./src/templates/layout.mjs";
import * as P from "./src/templates/pages.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "dist");

async function hashDir(dir) {
  const h = createHash("sha1");
  for (const f of (await readdir(dir, { recursive: true })).sort()) {
    try { h.update(await readFile(join(dir, f))); } catch { /* directory */ }
  }
  return h;
}

async function write(path, content) {
  const file = join(OUT, path.endsWith("/") ? path + "index.html" : path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await cp(join(ROOT, "static"), OUT, { recursive: true });
  await cp(join(ROOT, "shared/form-schema.js"), join(OUT, "assets/js/form-schema.js"));
  await cp(join(ROOT, "shared/contact-schema.js"), join(OUT, "assets/js/contact-schema.js"));

  const h = await hashDir(join(ROOT, "static/assets"));
  h.update(await readFile(join(ROOT, "shared/form-schema.js")));
  h.update(await readFile(join(ROOT, "shared/contact-schema.js")));
  h.update(JSON.stringify(config));
  const v = h.digest("hex").slice(0, 10);

  // Public runtime config (no secrets)
  const pub = { contact: config.contact, social: config.social, tracking: config.tracking, turnstileSiteKey: config.turnstileSiteKey, formEndpoint: config.formEndpoint, routes: ROUTES };
  await write("assets/js/site-config.js", `window.CDO_CONFIG=${JSON.stringify(pub)};\n`);

  const pages = [];
  for (const lang of ["fr", "en"]) {
    pages.push([ROUTES.home[lang], P.home(lang, v)]);
    pages.push([ROUTES.services[lang], P.servicesPage(lang, v)]);
    for (const s of services) pages.push([ROUTES["svc-" + s.id][lang], P.servicePage(lang, s, v)]);
    pages.push([ROUTES.firm[lang], P.firmPage(lang, v)]);
    pages.push([ROUTES.quality[lang], P.qualityPage(lang, v)]);
    pages.push([ROUTES.request[lang], P.requestPage(lang, v)]);
    pages.push([ROUTES.contact[lang], P.contactPage(lang, v)]);
    pages.push([ROUTES.legal[lang], P.legalPage(lang, v)]);
    pages.push([ROUTES.privacy[lang], P.privacyPage(lang, v)]);
    pages.push([ROUTES.cookies[lang], P.cookiesPage(lang, v)]);
  }
  for (const [path, html] of pages) await write(path, html);
  await write("404.html", P.notFound(v));

  // Brand assets
  await write("assets/img/logo.svg", logo("dark"));
  await write("assets/img/logo-light.svg", logo("light"));

  // Sitemap with hreflang alternates
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = Object.entries(ROUTES).flatMap(([, r]) => ["fr", "en"].map(l => `  <url>
    <loc>${abs(r[l])}</loc><lastmod>${lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="fr" href="${abs(r.fr)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${abs(r.en)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(r.fr)}"/>
  </url>`));
  await write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`);
  await write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${abs("/sitemap.xml")}\n`);
  await write("site.webmanifest", JSON.stringify({
    name: "CDO Consulting", short_name: "CDO", start_url: "/", display: "browser", background_color: "#10243A", theme_color: "#10243A",
    icons: [{ src: "/assets/img/favicon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/assets/img/icon-512.png", sizes: "512x512", type: "image/png" }],
  }, null, 2));

  console.log(`Built ${pages.length + 1} pages → dist/ (asset version ${v})`);
}

main().catch(e => { console.error(e); process.exit(1); });
