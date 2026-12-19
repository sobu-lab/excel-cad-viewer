import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [
  resolve(root, 'node_modules/occt-import-js/dist/occt-import-js.wasm'),
  resolve(root, 'node_modules/occt-import-js/occt-import-js.wasm'),
];
const src = candidates.find((p) => existsSync(p));
if (!src) {
  console.warn('[copy-wasm] occt-import-js.wasm not found yet; run npm install first.');
  process.exit(0);
}
const destDir = resolve(root, 'public');
mkdirSync(destDir, { recursive: true });
copyFileSync(src, resolve(destDir, 'occt-import-js.wasm'));
console.log(`[copy-wasm] copied ${src} -> public/occt-import-js.wasm`);
