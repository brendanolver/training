// One-off placeholder icon generator. Produces simple, documented placeholder
// PWA icons — not final branding. Re-run with `node scripts/generate-icons.mjs`
// if you want to regenerate them after tweaking the SVG below.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT_DIR = fileURLToPath(new URL("../public/icons/", import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });

const CHARCOAL = "#0c0d0f";
const ACCENT = "#d6ff3d";

function iconSvg({ size, padding }) {
  const inner = size - padding * 2;
  const stroke = Math.round(inner * 0.09);
  const cx = size / 2;
  const cy = size / 2;
  const r = inner / 2 - stroke;
  // Minimal mark: a stopwatch-style ring with a forward "progress" tick,
  // standing in for the finished brand mark.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${size * 0.22}" fill="${CHARCOAL}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ACCENT}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${r * 2 * Math.PI * 0.74} ${r * 2 * Math.PI}" transform="rotate(-90 ${cx} ${cy})"/>
    <circle cx="${cx}" cy="${cy}" r="${stroke * 0.9}" fill="${ACCENT}"/>
    <rect x="${cx - stroke * 0.45}" y="${cy - r - stroke * 1.6}" width="${stroke * 0.9}" height="${stroke * 1.1}" rx="${stroke * 0.3}" fill="${ACCENT}"/>
  </svg>`;
}

const targets = [
  { file: "icon-192.png", size: 192, padding: 0 },
  { file: "icon-512.png", size: 512, padding: 0 },
  { file: "icon-maskable-512.png", size: 512, padding: 80 },
  { file: "apple-touch-icon.png", size: 180, padding: 0 },
];

for (const t of targets) {
  const svg = Buffer.from(iconSvg(t));
  await sharp(svg).png().toFile(`${OUT_DIR}${t.file}`);
  console.log(`wrote ${t.file}`);
}
