import { defineConfig } from "cf/config";

export default defineConfig({
  accountId: "7566357725ada96d61729e5cdb699de1",
  // `entrypoint` を書かない = assets-only Worker。リクエストを受け取るコードが
  // 一切デプロイされないので、「アップロードしたファイルは送信されない」が
  // 実装の努力ではなく構成から従う。
  worker: {
    name: "musescore-linter-web",
    compatibilityDate: "2026-12-17",
    workersDev: true,
    assets: {
      htmlHandling: "auto-trailing-slash",
      // 1 ページの静的サイトなので single-page-application（存在しないパスに
      // 200 + index.html を返す）ではなく 404 を返す。
      notFoundHandling: "404-page",
    },
  },
});
