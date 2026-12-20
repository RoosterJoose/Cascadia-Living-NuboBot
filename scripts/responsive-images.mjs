// Generates responsive WebP + AVIF variants for every image in public/images
// and writes src/data/image-manifest.json (srcset strings keyed by source path).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'public', 'images');
const outDir = path.join(srcDir, 'r');
const manifestPath = path.join(root, 'src', 'data', 'image-manifest.json');

const WIDTHS = [480, 800, 1200, 1600];
const WEBP = { quality: 74, effort: 4 };
const AVIF = { quality: 48, effort: 2 };

if (!fs.existsSync(srcDir)) {
  console.log('No public/images directory — skipping responsive images.');
  process.exit(0);
}
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.dirname(manifestPath), { recursive: true });

const started = Date.now();
const sources = fs
  .readdirSync(srcDir)
  .filter((f) => /\.(webp|jpe?g|png)$/i.test(f) && fs.statSync(path.join(srcDir, f)).isFile())
  .sort();

const manifest = {};
const expected = new Set();
let generated = 0;

for (const file of sources) {
  const srcPath = path.join(srcDir, file);
  const srcStat = fs.statSync(srcPath);
  const base = file.replace(/\.[^.]+$/, '');
  const meta = await sharp(srcPath).metadata();
  const native = meta.width;
  const widths = [...new Set([...WIDTHS.filter((w) => w < native * 0.94), native])].sort((a, b) => a - b);
  const webp = [];
  const avif = [];
  for (const w of widths) {
    for (const fmt of ['webp', 'avif']) {
      const outName = `${base}-${w}.${fmt}`;
      const outPath = path.join(outDir, outName);
      expected.add(outName);
      const fresh = fs.existsSync(outPath) && fs.statSync(outPath).mtimeMs >= srcStat.mtimeMs;
      if (!fresh) {
        const pipe = sharp(srcPath).resize({ width: w, withoutEnlargement: true });
        if (fmt === 'webp') await pipe.webp(WEBP).toFile(outPath);
        else await pipe.avif(AVIF).toFile(outPath);
        generated++;
      }
      const url = `/images/r/${outName}`;
      if (fmt === 'webp') webp.push(`${url} ${w}w`);
      else avif.push(`${url} ${w}w`);
    }
  }
  manifest[`/images/${file}`] = { w: meta.width, h: meta.height, webp: webp.join(', '), avif: avif.join(', ') };
}

// remove stale variants not belonging to any current source
let removed = 0;
for (const f of fs.readdirSync(outDir)) {
  if (!expected.has(f)) {
    fs.rmSync(path.join(outDir, f), { force: true });
    removed++;
  }
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(
  `responsive-images: ${sources.length} images · ${generated} variants generated · ${removed} stale removed · ${((Date.now() - started) / 1000).toFixed(1)}s`,
);
