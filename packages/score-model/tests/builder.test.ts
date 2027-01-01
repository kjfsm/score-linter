import { describe, expect, it } from "vite-plus/test";

import { createScoreBuilder } from "../src/builder.ts";

const onePart = [{ id: "P1", name: "Vn", staffCount: 1 }];
const measure = (label: string, startTick: number) => ({
  label,
  startTick,
  ticks: 1920,
  timeSignature: null,
});

describe("createScoreBuilder", () => {
  it("小節の頭からの位置を、あとから足した小節で tick に直す", () => {
    const builder = createScoreBuilder(onePart);
    builder.addBarline(0, { at: { measure: 2, offset: "end" }, kind: "final" });
    builder.addRest(0, 0, {
      at: { measure: 2, offset: 480 },
      duration: null,
      tuplet: false,
      fermata: false,
    });
    builder.addHairpin({
      staff: 0,
      start: { measure: 1, offset: 960 },
      end: { measure: 2, offset: 0 },
    });
    builder.addMeasure(measure("1", 0));
    builder.addMeasure(measure("2", 1920));

    const score = builder.finish();
    expect(score.staves[0]?.barlines).toEqual([{ tick: 3840, measure: 2, kind: "final" }]);
    expect(score.staves[0]?.voices[0]?.events[0]).toMatchObject({ tick: 2400, measure: 2 });
    expect(score.hairpins).toEqual([{ staff: 0, startTick: 960, endTick: 1920 }]);
  });

  it("返した和音に書き足した記号は、finish で重複を除いて名前順になる", () => {
    const builder = createScoreBuilder(onePart);
    const chord = builder.addChord(0, 0, {
      at: { measure: 1, tick: 0 },
      duration: null,
      tuplet: false,
      fermata: false,
      notes: [],
      articulations: ["staccato"],
    });
    chord.articulations.push("accent", "staccato");

    const [event] = builder.finish().staves[0]?.voices[0]?.events ?? [];
    expect(event).toMatchObject({ articulations: ["accent", "staccato"] });
  });

  it("無い小節を指す位置は投げる", () => {
    const builder = createScoreBuilder(onePart);
    builder.addBarline(0, { at: { measure: 3, offset: 0 }, kind: "other" });
    expect(() => builder.finish()).toThrow("小節 3 はありません");
  });
});
