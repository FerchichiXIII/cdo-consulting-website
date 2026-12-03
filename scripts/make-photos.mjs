// Builds the responsive WebP photos served by the site from the master JPEGs in assets-src/photos/.
// Usage: npm run photos   (requires cwebp: `brew install webp`)
import { execFileSync } from "node:child_process";
import { readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC = join(ROOT, "assets-src/photos");
const OUT = join(ROOT, "static/assets/img/photos");
export const WIDTHS = [640, 1080, 1600, 2000];
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(SRC).filter(f => f.endsWith(".jpg"))) {
  const name = f.replace(/\.jpg$/, "");
  for (const w of WIDTHS) {
    execFileSync("cwebp", ["-quiet", "-q", w >= 1600 ? "64" : "70", "-m", "6", "-sharp_yuv", "-metadata", "none", "-resize", String(w), "0", join(SRC, f), "-o", join(OUT, `${name}-${w}.webp`)]);
  }
  console.log("✓", name);
}
