// Renders the raster brand assets (Open Graph images, touch icons, favicon.ico) with headless Chrome.
// Usage: npm run images   (requires Google Chrome; set CHROME=/path/to/chrome if needed)
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { logo } from "../src/templates/layout.mjs";
import { heroDashboard } from "../src/templates/illustrations.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "static/assets/img");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const tmp = mkdtempSync(join(tmpdir(), "cdo-img-"));
const fav = readFileSync(join(OUT, "favicon.svg"), "utf8");

function shot(name, html, w, h) {
  const f = join(tmp, name + ".html");
  writeFileSync(f, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}</style></head><body>${html}</body></html>`);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${join(OUT, name + ".png")}`, "file://" + f], { stdio: "ignore" });
  console.log("✓", name + ".png");
}

const og = (title, sub, tag, en = false) => `<div style="position:relative;width:1200px;height:630px;background:radial-gradient(700px 420px at 90% 0%,rgba(199,166,106,.22),transparent 60%),linear-gradient(150deg,#0B1A2B,#10243A 50%,#18344E);font-family:Cambria,Georgia,serif;color:#fff;overflow:hidden">
  <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:56px 56px"></div>
  <div style="position:absolute;left:70px;top:64px;width:300px">${logo("light")}</div>
  <div style="position:absolute;left:70px;top:180px;width:600px">
    <div style="font:700 15px -apple-system,Arial;letter-spacing:.18em;color:#C7A66A;text-transform:uppercase;margin-bottom:22px">${tag}</div>
    <div style="font-size:48px;line-height:1.12;font-weight:700">${title}</div>
    <div style="font:22px/1.45 -apple-system,Arial;color:#D5DCE5;margin-top:26px">${sub}</div></div>
  <div style="position:absolute;right:20px;top:90px;width:520px">${en ? heroDashboard("").replace(">Clôture<", ">Close<").replace("+12,4 %", "+12.4%") : heroDashboard("")}</div>
  <div style="position:absolute;left:70px;bottom:46px;font:20px -apple-system,Arial;color:#C7A66A">consulting-cdo.com</div></div>`;

shot("og-fr", og("La maîtrise financière au service de votre développement.", "Comptabilité, paie, finance et contrôle de gestion pour les entreprises françaises.", "Externalisation · Équipes dédiées"), 1200, 630);
shot("og-en", og("Financial control that drives your growth.", "Accounting, payroll, finance and management control for French businesses.", "Outsourcing · Dedicated teams", true), 1200, 630);
const icon = s => `<div style="width:${s}px;height:${s}px">${fav.replace("<svg ", `<svg width="${s}" height="${s}" `)}</div>`;
shot("apple-touch-icon", icon(180), 180, 180);
shot("icon-512", icon(512), 512, 512);
shot("favicon-32", icon(32), 32, 32);

// favicon.ico = ICO container wrapping the 32×32 PNG
const png = readFileSync(join(OUT, "favicon-32.png"));
const ico = Buffer.alloc(22);
ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4);
ico.writeUInt8(32, 6); ico.writeUInt8(32, 7); ico.writeUInt8(0, 8); ico.writeUInt8(0, 9);
ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(png.length, 14); ico.writeUInt32LE(22, 18);
writeFileSync(join(ROOT, "static/favicon.ico"), Buffer.concat([ico, png]));
console.log("✓ favicon.ico");
