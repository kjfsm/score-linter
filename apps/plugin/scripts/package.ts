import * as fs from "node:fs";
import * as path from "node:path";

import { zipPlugin } from "@score-linter/musescore-plugin-kit/build";

const ROOT = path.join(import.meta.dirname, "..");
const REPO_ROOT = path.join(ROOT, "../..");
// MuseScore のプラグインフォルダに展開される名前。変えると、上書きで更新した利用者の環境に
// 旧フォルダが残って同じプラグインが 2 つ並ぶので、リポジトリ名とは揃えない。
const PLUGIN_DIR = "musescore-linter";

const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
  version: string;
};
// musescore-linter-plugin.zip は 2.4.0 以前のプラグインが更新リンクに使う旧名。
const zipNames = [`score-linter-${version}.zip`, "score-linter.zip", "musescore-linter-plugin.zip"];

zipPlugin({
  distDir: path.join(ROOT, "dist"),
  pluginDir: PLUGIN_DIR,
  extraFiles: { "README.md": path.join(REPO_ROOT, "README.md") },
  outputs: zipNames.map((name) => path.join(ROOT, name)),
});
for (const name of zipNames) {
  console.log(`✓ Created ${name}`);
}
