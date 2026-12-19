# Excel CADビューアー（検証用プロトタイプ）

three.js + occt-import-js で作る最小CADビューアーを、React / TypeScript の
Excel Office.js アドイン（タスクペイン）として動かせるか検証するためのプロジェクトです。

## 目的・検証チェックリスト

- [ ] Windows版Excelのタスクペイン（WebView2）で WebGL（three.js）が描画できるか
- [ ] occt-import-js の WASM（数MB）がタスクペイン内で読み込めるか（CSP・配信パス含む）
- [ ] タスクペイン内でファイル選択／ドラッグ＆ドロップができるか
- [ ] STEP / IGES / BREP をパースしてメッシュ表示できるか
- [ ] Office.js（Excel.run）でシートに値を書き込めるか
- [ ] GitHub Pages 配信版を Excel on the web のタスクペイン（iframe）で表示できるか

対応形式: STEP (.step/.stp)、IGES (.iges/.igs)、BREP (.brep/.brp)

## ブラウザで動かす（まずはこちら）

```bash
npm install
npm run dev
```

https://localhost:3000/ を開きます（自己署名証明書のため警告が出たら許可してください）。
ファイルを選択すると3D表示され、メッシュ数・三角形数・外形寸法が出ます。
「シートに書き込む」はExcel外ではエラーメッセージ表示のみです（想定通り）。

型チェック／ビルド:

```bash
npm run typecheck
npm run build
```

## Windows版Excelでテストする（サイドロード）

1. 上記の通り `npm run dev` で https://localhost:3000/ を起動しておく
   （Officeアドインは開発時もHTTPS必須です。本プロジェクトは
   `@vitejs/plugin-basic-ssl` の自己署名証明書を使います）
2. Edgeで https://localhost:3000/ を一度開き、証明書の警告を許可して信頼させる
   （うまくいかない場合は `office-addin-dev-certs` で証明書を作り直す方法もあります）
3. Excelを開き、「挿入」→「アドイン」→「その他のアドイン」→
   「マイ アドインのアップロード」から、このプロジェクトの `manifest.xml` を選ぶ
   - 共有フォルダカタログを使う方法でも可
4. ホームタブに「CADビューアー」ボタンが出るので押してタスクペインを開く
5. サンプルSTEPファイル（`samples/README.md` 参照）を選んで表示を確認
6. 「シートに書き込む」でアクティブシートの A1 から表が書き込まれるか確認

## GitHub Pagesで公開してWebでも使う

GitHub Pages はタスクペインのWebアプリ（とマニフェストファイルのダウンロード）を
ホスティングするだけです。**ExcelはURLから直接アドインをインストールできません。**
マニフェストをダウンロードして、Excel側でアップロードする必要があります。

前提: リポジトリ名は仮に `excel-cad-viewer` としています。違う場合は
`.github/workflows/deploy-pages.yml` の `VITE_BASE` と `manifest-pages.xml` /
`public/manifest-pages.xml` のURL（`https://sobu-lab.github.io/excel-cad-viewer/`）を
実際のリポジトリ名に合わせて変更してください。

1. GitHubにリポジトリを作成して push する（このプロトタイプ作成時点では未実施）
2. リポジトリの Settings → Pages → Source を「GitHub Actions」にする
3. main へ push すると `.github/workflows/deploy-pages.yml` が
   `VITE_BASE=/excel-cad-viewer/` でビルドして Pages へデプロイする
4. https://sobu-lab.github.io/excel-cad-viewer/ がブラウザで開けるか確認
   （WASMもサブパス配下から読めるよう `import.meta.env.BASE_URL` 経由で解決しています）
5. マニフェストをダウンロード:
   https://sobu-lab.github.io/excel-cad-viewer/manifest-pages.xml
6. Excel on the web: 「ホーム」→「アドイン」→「詳細設定」→
   「マイ アドインのアップロード」でダウンロードした `manifest-pages.xml` を選ぶ
   （Windows版Excelでも同じマニフェストをアップロードすればPages版を読み込めます）

なお、github.io は `X-Frame-Options` を送らないため、Excel on the web の
iframe内への埋め込みは許可されるはずです（要実機確認）。

## 構成メモ

- `src/App.tsx` … タスクペインUI（日本語ラベル、ファイル選択／D&D、統計表示）
- `src/CadViewer.tsx` … three.js表示（OrbitControls、自動フィット、破棄処理、リサイズ）
- `src/occt.ts` … occt-import-js 初期化と STEP/IGES/BREP パース
  - WASMは `scripts/copy-wasm.mjs` が `node_modules/occt-import-js/dist/` から
    `public/occt-import-js.wasm` へコピーし、`locateFile` で
    `import.meta.env.BASE_URL` 配下を指します（Pagesのサブパス対応）
- `src/office.ts` … Office.js でシートへ書き込み（Excel外ではフォールバック）
- `manifest.xml` … localhost開発用マニフェスト
- `manifest-pages.xml` … GitHub Pages用マニフェスト（`public/` にも同梱して配信）
- アイコンは `public/assets/icon-*.png`（仮の単色アイコン）

## 既知のリスク・未確認点

- WASMサイズが数MBあるため、タスクペイン初回読み込みが遅い可能性
- Excel側WebViewのCSPや証明書まわりで WASM / Office.js 読み込みが止まる可能性
- タスクペイン内でのファイル選択・ドラッグ＆ドロップの可否（Windows / Web で要確認）
- 大きなアセンブリではパースが重く、UIが固まる可能性（将来はWeb Worker化）
- 単位系（mm前提の表示）や色・階層表示は最小実装

## 次のステップ

1. Windows版Excelでサイドロードして上記チェックリストを実機確認
2. 問題なければGitHubリポジトリを作成し、Pages公開＋Excel on the webでも確認
3. Web Workerでのパース、部品ツリー表示、断面・計測などの機能追加を検討
