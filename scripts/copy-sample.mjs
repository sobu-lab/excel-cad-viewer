// Copy a tiny sample STEP file from occt-import-js test files so users can
// test the viewer without a CAD file at hand (e.g. on iPhone).
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(
  root,
  "node_modules/occt-import-js/test/testfiles/cube-fcstd/cube.step",
);
const destDir = join(root, "public", "samples");
const dest = join(destDir, "cube.step");

if (!existsSync(src)) {
  console.warn(`[copy-sample] sample not found: ${src}`);
  process.exit(0);
}
mkdirSync(destDir, { recursive: true });
copyFileSync(src, dest);
console.log(`[copy-sample] copied ${src} -> public/samples/cube.step`);
