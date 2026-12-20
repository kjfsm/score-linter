# 検証ゲート

**ルートで `pnpm verify` を中断なく1回で通す。** CI も同じコマンドを叩く。ゲートを足すときは、ルートの `package.json` の `verify`(turbo のタスクグラフ)か、各パッケージの scripts に足す。

```bash
pnpm verify
```

`turbo boundaries`(層の境界)のあと、`turbo run lint knip docs:check typecheck test build package test:e2e` を回す。lint は `vp lint && vp fmt --check`、型は `tsc --noEmit`、テストは `vp test run --coverage`。

- 1つだけ回すときは `pnpm lint`・`pnpm typecheck`・`pnpm test`。整形の自動修正は `pnpm lint:fix`。
- プラグインのバンドルを QJSEngine で動かし QML を `qmllint` で見る検査は、Python が要るので `verify` の外にある(`apps/plugin/qjs/`)。CI とリリースだけが回す。

## 観測

変更した層の入口を実際に1度駆動する。CLI は `pnpm lint:score`(`node apps/cli/src/main.ts`)で楽譜を食わせ、Web は `pnpm --filter @score-linter/web` の preview(`pnpm preview:web`)を PC 幅とスマホ幅で開く。
