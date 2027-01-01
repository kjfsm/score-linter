/** プラグインの配布物を作る Node の道具。QML のエンジンには入らない。 */
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  existsSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

import { build } from "esbuild";
import { zipSync } from "fflate";

export interface BundleOptions {
  entry: string;
  outfile: string;
}

/**
 * QML の `import "bundle.js" as Bundle` で読める 1 ファイルにまとめ、書いた文字数を返す。
 * エントリの export は `Bundle.api` から呼ぶ。
 */
export async function bundleForQml({ entry, outfile }: BundleOptions): Promise<number> {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    legalComments: "none",
    format: "iife",
    globalName: "__bundle__",
    target: "es2017", // QML の V4 エンジンは ES2017 相当をサポート
    write: false,
  });
  const [bundle] = result.outputFiles;
  if (!bundle) {
    throw new Error("esbuild が出力ファイルを返しませんでした");
  }
  // QML の import からは、トップレベルの var しか見えない
  const output = [".pragma library", "", bundle.text, "", "var api = __bundle__;", ""].join("\n");
  mkdirSync(dirname(outfile), { recursive: true });
  writeFileSync(outfile, output, "utf8");
  return output.length;
}

export interface CopyQmlOptions {
  /** 入口の QML。`outDir` に同じ名前で置く。 */
  main: string;
  /** 入口から使う QML のディレクトリ。`outDir` の同じ名前の下に `*.qml` を写す。 */
  qmlDir?: string;
  outDir: string;
  /** 入口の QML の中で置き換える文字列（版やビルド日の埋め込み、import の書き換え）。 */
  replacements: Readonly<Record<string, string>>;
}

export function copyQml({ main, qmlDir, outDir, replacements }: CopyQmlOptions): void {
  let content = readFileSync(main, "utf8");
  for (const [from, to] of Object.entries(replacements)) {
    // 置き換え忘れに気づけるよう、無いものを指定したら落とす
    if (!content.includes(from)) {
      throw new Error(`${main} に ${from} がありません`);
    }
    content = content.split(from).join(to);
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, basename(main)), content, "utf8");
  if (!qmlDir) {
    return;
  }
  const qmlDst = join(outDir, basename(qmlDir));
  mkdirSync(qmlDst, { recursive: true });
  for (const file of readdirSync(qmlDir)) {
    if (file.endsWith(".qml")) {
      copyFileSync(join(qmlDir, file), join(qmlDst, file));
    }
  }
}

function collectFiles(srcDir: string, zipPrefix: string, files: Record<string, Uint8Array>) {
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = join(srcDir, entry.name);
    const zipPath = `${zipPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      collectFiles(srcPath, zipPath, files);
    } else {
      files[zipPath] = readFileSync(srcPath);
    }
  }
}

export interface ZipOptions {
  distDir: string;
  /** MuseScore のプラグインフォルダに展開されるディレクトリ名。 */
  pluginDir: string;
  /** `pluginDir` に足すファイル。ZIP の中の名前 → 元のパス。 */
  extraFiles?: Readonly<Record<string, string>>;
  /** 書き出す ZIP のパス。どれも同じ中身。 */
  outputs: ReadonlyArray<string>;
}

export function zipPlugin({ distDir, pluginDir, extraFiles = {}, outputs }: ZipOptions): void {
  if (!existsSync(distDir)) {
    throw new Error(`${distDir} がありません。先にビルドしてください`);
  }
  const files: Record<string, Uint8Array> = {};
  collectFiles(distDir, pluginDir, files);
  for (const [name, source] of Object.entries(extraFiles)) {
    files[`${pluginDir}/${name}`] = readFileSync(source);
  }
  const zipped = zipSync(files);
  for (const output of outputs) {
    writeFileSync(output, zipped);
  }
}
