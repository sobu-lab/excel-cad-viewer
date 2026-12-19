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

export async function parseCadFile(file: File): Promise<OcctResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const bytes = new Uint8Array(await file.arrayBuffer());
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
      throw new Error(`未対応の拡張子です: .${ext}（STEP / IGES / BREP のみ）`);
  }
  if (!result.success) {
    throw new Error('CADファイルの読み込みに失敗しました（occt-import-js が success=false を返しました）。');
  }
  if (!result.meshes || result.meshes.length === 0) {
    throw new Error('メッシュが見つかりませんでした。');
  }
  return result;
}
