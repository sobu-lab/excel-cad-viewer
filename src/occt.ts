import occtFactory, { type OcctModule, type OcctResult } from 'occt-import-js';

let occtPromise: Promise<OcctModule> | null = null;

export function getOcct(): Promise<OcctModule> {
  if (!occtPromise) {
    const wasmUrl = `${import.meta.env.BASE_URL}occt-import-js.wasm`;
    occtPromise = occtFactory({
      locateFile: (path: string) => (path.endsWith('.wasm') ? wasmUrl : path),
    });
  }
  return occtPromise;
}

/** Minimal STL parser (binary + ASCII), grouping faces by color.
 *  Binary per-face color uses VisCAM-style attribute bits:
 *  bit15 set, then 5 bits each for R, G, B. */
export function parseStl(bytes: Uint8Array): OcctResult {
  const byColor = new Map<string, { color: [number, number, number]; positions: number[] }>();
  const addTri = (verts: number[][], color: [number, number, number]) => {
    const key = color.map((v) => v.toFixed(3)).join(',');
    let entry = byColor.get(key);
    if (!entry) {
      entry = { color, positions: [] };
      byColor.set(key, entry);
    }
    for (const v of verts) entry.positions.push(v[0], v[1], v[2]);
  };

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const triCount = bytes.byteLength >= 84 ? view.getUint32(80, true) : 0;
  const isBinary = triCount > 0 && 84 + triCount * 50 === bytes.byteLength;
  if (isBinary) {
    let offset = 84;
    for (let i = 0; i < triCount; i++) {
      const verts: number[][] = [];
      for (let v = 0; v < 3; v++) {
        const base = offset + 12 + v * 12;
        verts.push([
          view.getFloat32(base, true),
          view.getFloat32(base + 4, true),
          view.getFloat32(base + 8, true),
        ]);
      }
      const attr = view.getUint16(offset + 48, true);
      const color: [number, number, number] =
        attr & 0x8000
          ? [((attr >> 10) & 31) / 31, ((attr >> 5) & 31) / 31, (attr & 31) / 31]
          : [0.56, 0.72, 0.85];
      addTri(verts, color);
      offset += 50;
    }
  } else {
    const text = new TextDecoder().decode(bytes);
    const verts: number[][] = [];
    for (const line of text.split('\n')) {
      const m = line.trim().match(/^vertex\s+(\S+)\s+(\S+)\s+(\S+)$/);
      if (m) {
        verts.push([Number(m[1]), Number(m[2]), Number(m[3])]);
        if (verts.length === 3) {
          addTri(verts, [0.56, 0.72, 0.85]);
          verts.length = 0;
        }
      }
    }
  }

  const meshes = [...byColor.values()].map((e) => ({
    color: e.color,
    attributes: { position: { array: new Float32Array(e.positions) } },
  }));
  if (meshes.length === 0) throw new Error('STLの読み込みに失敗しました。');
  return { success: true, meshes };
}

export async function parseCadFile(file: File): Promise<OcctResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ext === 'stl') return parseStl(bytes);
  const occt = await getOcct();
  let result: OcctResult;
  switch (ext) {
    case 'step':
    case 'stp':
      result = occt.ReadStepFile(bytes, null);
      break;
    case 'iges':
    case 'igs':
      result = occt.ReadIgesFile(bytes, null);
      break;
    case 'brep':
    case 'brp':
      result = occt.ReadBrepFile(bytes, null);
      break;
    default:
      throw new Error(`未対応の拡張子です: .${ext}（STEP / IGES / BREP / STL のみ）`);
  }
  if (!result.success) {
    throw new Error('CADファイルの読み込みに失敗しました（occt-import-js が success=false を返しました）。');
  }
  if (!result.meshes || result.meshes.length === 0) {
    throw new Error('メッシュが見つかりませんでした。');
  }
  return result;
}
