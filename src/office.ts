export interface CadStats {
  fileName: string;
  meshCount: number;
  triangleCount: number;
  size: { x: number; y: number; z: number };
}

export function isInExcel(): boolean {
  return (
    typeof Office !== 'undefined' &&
    !!Office.context &&
    Office.context.host === Office.HostType.Excel
  );
}

export async function writeStatsToSheet(stats: CadStats): Promise<void> {
  if (!isInExcel()) {
    throw new Error('Excel内ではないため、シートへの書き込みはできません（ブラウザプレビュー中）。');
  }
  await Excel.run(async (context) => {
    const sheet = context.workbook.worksheets.getActiveWorksheet();
    // Write a small table starting at A1 of the active sheet.
    const rows: (string | number)[][] = [
      ['項目', '値'],
      ['ファイル名', stats.fileName],
      ['メッシュ数', stats.meshCount],
      ['三角形数', stats.triangleCount],
      ['外形 X', stats.size.x],
      ['外形 Y', stats.size.y],
      ['外形 Z', stats.size.z],
    ];
    const range = sheet.getRangeByIndexes(0, 0, rows.length, 2);
    range.values = rows;
    range.format.autofitColumns();
    await context.sync();
  });
}
