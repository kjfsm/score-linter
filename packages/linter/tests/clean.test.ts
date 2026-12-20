import { describe, expect, it } from "vite-plus/test";

import { cleanScore, quintetScore, runAll } from "./helpers.ts";

describe("テスト用の最小の楽譜", () => {
  it("どの組み込みルールにも引っかからない", () => {
    expect(runAll(cleanScore())).toEqual([]);
    expect(runAll(quintetScore())).toEqual([]);
  });
});
