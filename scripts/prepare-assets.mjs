// Rebuilds local image assets from base64 chunk files stored in assets-chunks/.
// This keeps the repository small and text-friendly while preserving full-quality imagery.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chunksRoot = path.join(root, 'assets-chunks');
if (!fs.existsSync(chunksRoot)) {
  console.log('No assets-chunks directory — using existing public images.');
  process.exit(0);
}
const groups = new Map();
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      const rel = path.relative(chunksRoot, full).replace(/\\/g, '/');
      const base = rel.replace(/\.\d+$/, '');
      if (!groups.has(base)) groups.set(base, []);
      groups.get(base).push({ name: entry.name, full });
    }
  }
}
walk(chunksRoot);
for (const [rel, files] of groups) {
  files.sort((a, b) => a.name.localeCompare(b.name));
  const base64 = files.map((f) => fs.readFileSync(f.full, 'utf8').trim()).join('');
  const target = path.join(root, 'public', rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, Buffer.from(base64, 'base64'));
  console.log('Restored public/' + rel);
}
