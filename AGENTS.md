# score-linter

MuseScore 4 向け静的解析プラグイン。pnpm monorepo。ビルド・テスト・リリースは Turborepo + Changesets。
コマンド・ディレクトリ構成は [README.md](./README.md)。検証ゲートは `pnpm verify` 1 本（境界・lint・knip・README の生成物・型・テストとカバレッジ・ビルド・Web の E2E）。CI も同じコマンドを叩く。CI とリリースはこれに加えて、プラグインのバンドルを QJSEngine で動かし QML を qmllint で見る（Python が要るので verify の外。`apps/plugin/qjs/`）。

## 構成の要点

**楽譜を読む側と、検査する側が分離している。** `score-model` が楽譜の構造と注記の解釈を持つ
（ソースにもホストにも依存しない）。`reader-musicxml`・`reader-musescore` が `ScoreData`（JSON にできる純データ。
`src/data.ts`）を作り、`linkScore` が相互参照を張った `Score`（`src/model.ts`）にする。`linter` のルールは `Score` だけを見る。MuseScore を触るのは `reader-musescore` と
`musescore-plugin-kit` だけ。`lint-app` は設定・並べ替え・件数・出力の整形を持ち、
ホスト（`apps/plugin`・`cli`・`web`）は `createLintApp` の返す入口を呼ぶだけにする（`createLinter` を直接組み立てない）。

- 層の境界は、依存の宣言を各 package.json、どの層がどの層に依存してよいかをルートの `turbo.json` の
  `boundaries` に書き、`pnpm boundaries`（`turbo boundaries`）で検査する。pnpm は isolated linker なので、
  宣言していない import は解決できない。テストが使うものも、そのパッケージの devDependencies に宣言する。
- `score-model` の型に特定のルール専用の項目を足さない。ルールが欲しい情報は、注記の解釈（`interpret.ts`）か、
  楽譜の要素どうしのつながり（`link.ts`）で出す。
- プラグインのバンドルに入るパッケージは、自分の `tsconfig.json`（`src` だけを見る）を `lib: ["ES2017"]`・
  `types: []` にして型検査する（QML の JS エンジンに無い API を弾くため）。テストは `tests/tsconfig.json` で
  Node の型付きで見る。バンドルに入る新しいパッケージを作るときは、この 2 つの形をそのまま写す。
- `apps/web` はブラウザ完結の Web 版で、`main` を持たない assets-only Worker として配信する。
  **サーバー処理（`cloudflare.config.ts` の `entrypoint`・サーバー通信）を足さない** — 「ファイルを送信しない」という保証がこの構成に依存している。
- `apps/web` の UI は CSP（`style-src 'self'`）の制約を受ける。`style` 属性・インライン `<script>` を書かない。詳細は README「Web 版」節。

## MuseScore プラグイン用の kit

`packages/musescore-plugin-kit` は MuseScore API の型とヘルパで、このリポジトリの中で持つ
（npm には公開していない。公開先は、2 つ目のプラグインで使うときに決める）。

- kit は MuseScore の API だけを知る。`Score` やルールを import しない。
- 入口は 3 つ。`.`（QML のエンジンで動く。ES2017）、`./build`（`node/`。バンドル・QML の写し・ZIP）、
  `./testing`（テスト用のホストと楽譜の組み立て）。版の食い違いや更新の確認は値だけを返し、表示する文はプラグインが持つ。
- `src/api/generated/` は生成物。手で直さず、`tools/musescore-api-types-generator`
  を直して `pnpm generate:types` で作り直す。
- MuseScore API を扱う処理が kit に足りなければ、`reader-musescore` やホストで回避せず kit に足す。
- kit は MuseScore API の言い換えに徹する。Score のための読み取り（強弱記号の文字化・綴り・小節線の分類など）は `reader-musescore` に置く。

検証ゲートの詳細は [docs/agents/verification.md](docs/agents/verification.md)。
