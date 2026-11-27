// Icon generator for Color Vision (run: node tests/icons.make.js).
// Renders one inline SVG (eye / iris mark, two colors) at 16/32/48/128 px
// via Playwright element screenshots, then validates each PNG in Node
// (signature + IHDR dimensions) — no canvas dependency.
// Headless on purpose: the host has no display (audit fix E1).

import { mkdirSync, writeFileSync, existsSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconsDir = path.join(root, 'icons');

let playwright;
try {
  playwright = (await import('playwright')).default;
} catch {
  console.error('playwright is not installed. Run "npm install" in the repo root first.');
  process.exit(1);
}

// Brand mark: stylized eye — outer ring (accent), iris dot (accent),
// background circle (surface). Thick shapes only: must stay readable at 16px.
const ACCENT = '#1d4ed8'; // brand accent
const BG = '#f4f5fb';     // near-white surface
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <circle cx="64" cy="64" r="60" fill="${BG}"/>
  <circle cx="64" cy="64" r="46" fill="none" stroke="${ACCENT}" stroke-width="18"/>
  <circle cx="64" cy="64" r="17" fill="${ACCENT}"/>
</svg>`;

// Off-state mark: same geometry, muted gray palette — reads as "disabled"
// next to the colored toolbar icon (ring light gray, iris mid gray).
const ACCENT_GRAY = '#9e9e9e';
const BG_GRAY = '#eeeeee';
const svgGray = `
<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <circle cx="64" cy="64" r="60" fill="${BG_GRAY}"/>
  <circle cx="64" cy="64" r="46" fill="none" stroke="${ACCENT_GRAY}" stroke-width="18"/>
  <circle cx="64" cy="64" r="17" fill="${ACCENT_GRAY}"/>
</svg>`;

mkdirSync(iconsDir, { recursive: true });

const browser = await playwright.chromium.launch({ headless: true });
const page = await browser.newPage();

const sizes = [16, 32, 48, 128];
const files = [];
for (const [markup, suffix] of [[svg, ''], [svgGray, '-gray']]) {
  await page.setContent(`<div id="t" style="display:inline-block;line-height:0;">${markup}</div>`);
  const el = page.locator('#t svg');
  for (const size of sizes) {
    const file = path.join(iconsDir, `icon${size}${suffix}.png`);
    await el.evaluate((e, s) => {
      e.setAttribute('width', String(s));
      e.setAttribute('height', String(s));
      e.style.width = s + 'px';
      e.style.height = s + 'px';
    }, size);
    await el.screenshot({ path: file });
    files.push([file, size]);
  }
}
await browser.close();

// Validate: exists, >100 bytes, PNG signature, IHDR width/height match.
for (const [file, size] of files) {
  if (!existsSync(file)) {
    console.error(`FAIL: ${file} was not created`);
    process.exit(1);
  }
  const buf = readFileSync(file);
  if (buf.length <= 100) {
    console.error(`FAIL: ${file} too small (${buf.length} bytes)`);
    process.exit(1);
  }
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(sig)) {
    console.error(`FAIL: ${file} has no PNG signature`);
    process.exit(1);
  }
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== size || h !== size) {
    console.error(`FAIL: ${file} is ${w}x${h}, expected ${size}x${size}`);
    process.exit(1);
  }
  console.log(`OK: ${path.basename(file)} ${w}x${h} ${statSync(file).size} bytes`);
}
process.exit(0);
