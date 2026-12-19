// Generate a small Muse-inspired mascot sample as binary STL with
// per-face colors (VisCAM-style attribute bits, read by src/occt.ts).
// There is no official Muse STEP model, so this is a simple procedural
// stand-in: cream rounded body, face plate, black eyes, pink blush.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const triangles = []; // {verts: [[x,y,z]x3], color: [r,g,b] 0-1}

function pushTri(a, b, c, color) {
  triangles.push({ verts: [a, b, c], color });
}

function ellipsoid(center, radii, color, lonSegs = 28, latSegs = 20) {
  const point = (lon, lat) => {
    const theta = (lon / lonSegs) * Math.PI * 2;
    const phi = (lat / latSegs) * Math.PI;
    return [
      center[0] + radii[0] * Math.sin(phi) * Math.cos(theta),
      center[1] + radii[1] * Math.cos(phi),
      center[2] + radii[2] * Math.sin(phi) * Math.sin(theta),
    ];
  };
  for (let lat = 0; lat < latSegs; lat++) {
    for (let lon = 0; lon < lonSegs; lon++) {
      const a = point(lon, lat);
      const b = point(lon + 1, lat);
      const c = point(lon + 1, lat + 1);
      const d = point(lon, lat + 1);
      pushTri(a, d, c, color);
      pushTri(a, c, b, color);
    }
  }
}

function smile(center, arcRadius, tubeRadius, color) {
  const arcSegs = 24;
  const tubeSegs = 10;
  const ring = (i) => {
    const t = Math.PI * (1.15 + (0.7 * i) / arcSegs); // lower arc
    const cx = center[0] + arcRadius * Math.cos(t);
    const cy = center[1] + arcRadius * Math.sin(t);
    const pts = [];
    for (let j = 0; j < tubeSegs; j++) {
      const a = (j / tubeSegs) * Math.PI * 2;
      pts.push([
        cx + tubeRadius * Math.cos(a) * Math.cos(t),
        cy + tubeRadius * Math.cos(a) * Math.sin(t),
        center[2] + tubeRadius * Math.sin(a),
      ]);
    }
    return pts;
  };
  for (let i = 0; i < arcSegs; i++) {
    const r0 = ring(i);
    const r1 = ring(i + 1);
    for (let j = 0; j < tubeSegs; j++) {
      const j1 = (j + 1) % tubeSegs;
      pushTri(r0[j], r1[j], r1[j1], color);
      pushTri(r0[j], r1[j1], r0[j1], color);
    }
  }
}

const cream = [0.95, 0.89, 0.8];
const creamDark = [0.9, 0.82, 0.7];
const face = [1.0, 0.97, 0.91];
const black = [0.08, 0.08, 0.1];
const pink = [0.98, 0.62, 0.68];

ellipsoid([0, 0, 0], [30, 34, 28], cream); // body
ellipsoid([0, 3, 23], [20, 16, 9], face); // face plate
ellipsoid([-9, 7, 30], [3.4, 3.8, 2.4], black, 18, 12); // eyes
ellipsoid([9, 7, 30], [3.4, 3.8, 2.4], black, 18, 12);
ellipsoid([-15, -2, 27.5], [4.5, 2.6, 1.8], pink, 18, 12); // blush
ellipsoid([15, -2, 27.5], [4.5, 2.6, 1.8], pink, 18, 12);
smile([0, 1, 31.5], 5, 0.8, black);
ellipsoid([-31, -10, 2], [6, 11, 6], creamDark, 20, 14); // arms
ellipsoid([31, -10, 2], [6, 11, 6], creamDark, 20, 14);
ellipsoid([-14, -34, 7], [10, 5, 12], creamDark, 20, 14); // feet
ellipsoid([14, -34, 7], [10, 5, 12], creamDark, 20, 14);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const destDir = join(root, "public", "samples");
mkdirSync(destDir, { recursive: true });

const buf = Buffer.alloc(84 + triangles.length * 50);
buf.write("Muse sample (procedural, per-face colors)", 0, "ascii");
buf.writeUInt32LE(triangles.length, 80);
let offset = 84;
for (const { verts, color } of triangles) {
  const [a, b, c] = verts;
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  for (const v of [nx, ny, nz, ...a, ...b, ...c]) {
    buf.writeFloatLE(v, offset);
    offset += 4;
  }
  const r5 = Math.round(color[0] * 31);
  const g5 = Math.round(color[1] * 31);
  const b5 = Math.round(color[2] * 31);
  buf.writeUInt16LE(0x8000 | (r5 << 10) | (g5 << 5) | b5, offset);
  offset += 2;
}
writeFileSync(join(destDir, "muse.stl"), buf);
console.log(
  `[generate-muse-sample] wrote public/samples/muse.stl (${triangles.length} triangles, ${buf.length} bytes)`,
);
