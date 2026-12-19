import { useCallback, useState } from 'react';
import type { OcctResult } from 'occt-import-js';
import CadViewer, { type ViewerStats } from './CadViewer';
import { parseCadFile } from './occt';
import { isInExcel, writeStatsToSheet } from './office';

export default function App() {
  const [result, setResult] = useState<OcctResult | null>(null);
  const [fileName, setFileName] = useState('');
  const [stats, setStats] = useState<ViewerStats | null>(null);
  const [status, setStatus] = useState('STEP / IGES / BREP ファイルを選択してください。');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const loadFile = useCallback(async (file: File) => {
    setBusy(true);
    setError('');
    setStatus(`読み込み中: ${file.name} …`);
    try {
      const parsed = await parseCadFile(file);
      setFileName(file.name);
      setResult(parsed);
      setStatus(`読み込み完了: ${file.name}`);
    } catch (e) {
      setResult(null);
      setStats(null);
      setError(e instanceof Error ? e.message : String(e));
      setStatus('読み込みに失敗しました。');
    } finally {
      setBusy(false);
    }
  }, []);

  const loadSample = useCallback(async (name: string) => {
    try {
      const url = `${import.meta.env.BASE_URL}samples/${name}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`サンプルの取得に失敗しました (${res.status})`);
      const blob = await res.blob();
      await loadFile(new File([blob], name));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus('サンプルの読み込みに失敗しました。');
    }
  }, [loadFile]);

  const onWrite = async () => {
    if (!stats) return;
    setError('');
    try {
      await writeStatsToSheet({ fileName, ...stats });
      setStatus('シートの A1 から書き込みました。');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const fmt = (n: number) => n.toFixed(2);

  return (
    <div
      className={`app${dragOver ? ' drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void loadFile(file);
      }}
    >
      <h1>CADビューアー</h1>
      <p className="hint">
        {isInExcel() ? 'Excel タスクペインで実行中' : 'ブラウザプレビュー中（Excel外）'}
        。ファイルをドラッグ＆ドロップもできます。
      </p>

      <label className="file-button">
        ファイルを選択
        <input
          type="file"
          // No accept attribute: iOS Safari greys out files whose
          // extension/MIME it does not recognise (e.g. .stp), making
          // them unselectable. Extension is validated in parseCadFile.
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void loadFile(file);
            e.target.value = '';
          }}
        />
      </label>{' '}
      <button type="button" onClick={() => void loadSample('cube.step')} disabled={busy}>
        サンプルSTEP（18KB）を開く
      </button>{' '}
      <button type="button" onClick={() => void loadSample('muse.stl')} disabled={busy}>
        Museサンプルを開く
      </button>

      <p className="status">{busy ? '処理中…' : status}</p>
      {error && <p className="error">{error}</p>}

      <CadViewer result={result} onStats={setStats} />

      {stats && (
        <div className="stats">
          <div>ファイル名: {fileName}</div>
          <div>メッシュ数: {stats.meshCount}</div>
          <div>三角形数: {stats.triangleCount.toLocaleString()}</div>
          <div>
            外形寸法: X {fmt(stats.size.x)} × Y {fmt(stats.size.y)} × Z {fmt(stats.size.z)}
          </div>
          <button type="button" onClick={() => void onWrite()}>
            シートに書き込む
          </button>
        </div>
      )}
    </div>
  );
}
