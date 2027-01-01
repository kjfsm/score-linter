import { describe, expect, it } from "vite-plus/test";

import { isFermata, isTempo } from "../src/element-types.ts";
import type { ScoreItem } from "../src/items.ts";

describe("ScoreItem の絞り込み", () => {
  it("判定した要素の項目だけが読める", () => {
    const item = { name: "Tempo", tempo: 2 } as unknown as ScoreItem;
    // @ts-expect-error 絞る前は固有の項目が見えない
    expect(item.tempo).toBe(2);
    expect(isFermata(item)).toBe(false);
    if (!isTempo(item)) {
      expect.unreachable();
    }
    expect(item.tempo).toBe(2);
    // @ts-expect-error テンポに小節線の項目は無い
    expect(item.barlineType).toBeUndefined();
  });
});
