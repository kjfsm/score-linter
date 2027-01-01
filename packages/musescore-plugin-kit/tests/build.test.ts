import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { unzipSync } from "fflate";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { bundleForQml, copyQml, zipPlugin } from "../node/build.ts";

let dir = "";
const at = (...parts: Array<string>) => join(dir, ...parts);

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "kit-build-"));
  mkdirSync(at("qml"));
  writeFileSync(at("entry.ts"), "export const one = 1;\n");
  writeFileSync(at("Main.qml"), 'version: "__V__" "__V__"\n');
  writeFileSync(at("qml", "Row.qml"), "Item {}\n");
  writeFileSync(at("qml", "notes.txt"), "x");
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("プラグインの配布物", () => {
  it("束ねて、QML を写し、ZIP にする", async () => {
    await bundleForQml({ entry: at("entry.ts"), outfile: at("dist", "bundle.js") });
    const bundle = readFileSync(at("dist", "bundle.js"), "utf8");
    expect(bundle.startsWith(".pragma library\n")).toBe(true);
    expect(bundle).toContain("var api = __bundle__;");

    copyQml({
      main: at("Main.qml"),
      qmlDir: at("qml"),
      outDir: at("dist"),
      replacements: { __V__: "1.2.3" },
    });
    expect(readFileSync(at("dist", "Main.qml"), "utf8")).toBe('version: "1.2.3" "1.2.3"\n');

    zipPlugin({
      distDir: at("dist"),
      pluginDir: "my-plugin",
      extraFiles: { "README.md": at("qml", "notes.txt") },
      outputs: [at("a.zip")],
    });
    expect(Object.keys(unzipSync(readFileSync(at("a.zip")))).sort()).toEqual([
      "my-plugin/Main.qml",
      "my-plugin/README.md",
      "my-plugin/bundle.js",
      "my-plugin/qml/Row.qml",
    ]);
  });

  it("置き換える文字列が無ければ落とす", () => {
    expect(() =>
      copyQml({ main: at("Main.qml"), outDir: at("dist"), replacements: { __NONE__: "" } }),
    ).toThrow(/__NONE__/);
  });
});
