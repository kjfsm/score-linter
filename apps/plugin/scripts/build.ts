import * as fs from "node:fs";
import * as path from "node:path";

import { bundleForQml, copyQml } from "@score-linter/musescore-plugin-kit/build";

const ROOT = path.join(import.meta.dirname, "..");
const distDir = path.join(ROOT, "dist");

const size = await bundleForQml({
  entry: path.join(ROOT, "src/bundle-entry.ts"),
  outfile: path.join(distDir, "bundle.js"),
});
console.log(`✓ Built dist/bundle.js (${(size / 1024).toFixed(1)} KB)`);

// バージョンは package.json を単一情報源とし、ビルド時に注入する
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
  version: string;
};
const buildDate = new Date().toLocaleString("ja-JP", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Tokyo",
});
copyQml({
  main: path.join(ROOT, "ScoreLinter.qml"),
  qmlDir: path.join(ROOT, "qml"),
  outDir: distDir,
  replacements: {
    // dist/ の中では bundle.js が同じ階層になる
    'import "dist/bundle.js"': 'import "bundle.js"',
    __PLUGIN_VERSION__: pkg.version,
    __BUILD_DATE__: `ver. ${buildDate}`,
  },
});
console.log("✓ Copied ScoreLinter.qml and qml/");
