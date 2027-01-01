import { describe, expect, it } from "vite-plus/test";

import { linkScore } from "../src/link.ts";
import { buildScore } from "../src/spec.ts";
import type { ScoreSpec } from "../src/spec.ts";

const q = { numerator: 1, denominator: 4 };
const c4 = { pitch: 60, tpc: 14, line: 0, accidentalShown: false };
const e4 = { pitch: 64, tpc: 18, line: 1, accidentalShown: false };
const g4 = { pitch: 67, tpc: 15, line: 2, accidentalShown: false };

const linked = (spec: ScoreSpec) => linkScore(buildScore(spec));

describe("linkScore", () => {
  it("同じ ScoreData からは同じ Score を返す", () => {
    const data = buildScore({});
    expect(linkScore(data)).toBe(linkScore(data));
  });

  it("ScoreData は書き換えないので、リンクしたあとも JSON にできる", () => {
    const data = buildScore({ measures: [{}], chords: [{ tick: 0, duration: q, notes: [c4] }] });
    const before = JSON.stringify(data);
    linkScore(data);
    expect(JSON.stringify(data)).toBe(before);
  });

  it("無い小節や譜表を指すデータは throw する", () => {
    const score = buildScore({ chords: [{ tick: 0 }] });
    const event = score.staves[0]!.voices[0]!.events[0]!;
    event.measure = 9;
    expect(() => linkScore(score)).toThrow(/小節 9/);
    const slur = { staff: 3, voice: 0, startTick: 0, endTick: 1 };
    expect(() => linkScore({ ...buildScore({}), slurs: [slur] })).toThrow(/譜表 3/);
  });

  it("同名のパートでも、譜表は識別子でパートに束ねる", () => {
    const { parts, staves } = linked({
      parts: [
        { id: "a", name: "Horn", staffCount: 2 },
        { id: "b", name: "Horn" },
      ],
    });
    expect(staves.map((s) => s.part)).toEqual([parts[0], parts[0], parts[1]]);
    expect(parts[0]!.staves).toEqual([staves[0], staves[1]]);
  });

  it("和音は譜表・小節・次の和音につながり、譜表の chords は声部をまたいで時間順に並ぶ", () => {
    const score = linked({
      measures: [{}, {}],
      chords: [
        { tick: 1920, duration: q },
        { tick: 0, duration: q, notes: [c4] },
        { tick: 0, voice: 1, duration: q },
        { tick: 480, voice: 1, duration: q },
      ],
      rests: [{ tick: 480, duration: q }],
    });
    const [staff] = score.staves;
    const chords = staff!.chords;
    expect(chords.map((c) => [c.tick, c.voice])).toEqual([
      [0, 0],
      [0, 1],
      [480, 1],
      [1920, 0],
    ]);
    const [first, , , last] = chords;
    expect(first!.next).toBe(last);
    expect(last!.next).toBeNull();
    expect(last!.measure).toBe(score.measures[1]);
    expect(first!.staff).toBe(staff);
    expect(first!.notes[0]!.chord).toBe(first);

    const [voice] = staff!.voices;
    expect(voice!.eventsIn(score.measures[0]!).map((e) => e.type)).toEqual(["chord", "rest"]);
    expect(voice!.eventsIn(score.measures[1]!)).toEqual([last]);
    expect(staff!.voices[1]!.eventsIn(score.measures[1]!)).toEqual([]);
  });

  it("スラーは同じ声部の、最後を除く和音に掛かる", () => {
    const { staves } = linked({
      chords: [0, 480, 960, 1440].flatMap((tick) => [{ tick }, { tick, voice: 1 }]),
      slurs: [
        { startTick: 960, endTick: 1440 },
        { startTick: 0, endTick: 960 },
        { startTick: 480, endTick: 480, voice: 1 },
      ],
    });
    const { slurs, chords } = staves[0]!;
    expect(slurs.map((s) => s.start.tick)).toEqual([0, 480, 960]);
    const coveredBy = (voice: number) =>
      chords.filter((c) => c.voice === voice).map((c) => c.slurs.map((s) => s.start.tick));
    expect(coveredBy(0)).toEqual([[0], [0], [960], []]);
    expect(coveredBy(1)).toEqual([[], [], [], []]);
    expect(slurs[0]!.end.chord).toBe(chords.find((c) => c.tick === 960 && c.voice === 0));
  });

  it("スパナーの端が和音の上に無ければ chord は null、小節は tick を含むもの", () => {
    const score = linked({
      measures: [{}, {}, {}],
      chords: [{ tick: 0 }],
      slurs: [{ startTick: 0, endTick: 1920 * 2 - 1 }],
      hairpins: [{ startTick: 1920, endTick: 1920 * 9 }],
    });
    const { slurs, hairpins } = score.staves[0]!;
    expect(slurs[0]!.end).toMatchObject({ chord: null, measure: { serial: 2 } });
    expect(hairpins[0]!.start.measure.serial).toBe(2);
    expect(hairpins[0]!.end.measure.serial).toBe(3);
  });

  it("タイは音高の合う音につながり、一部の音だけのタイはほかの音に付かない", () => {
    const { staves } = linked({
      chords: [
        { tick: 0, notes: [c4, e4] },
        { tick: 480, notes: [c4, e4] },
      ],
      ties: [{ startTick: 0, endTick: 480, startPitch: 64, endPitch: 64 }],
    });
    const [first, second] = staves[0]!.chords;
    const [tie] = staves[0]!.ties;
    expect(first!.notes.map((n) => n.tieForward)).toEqual([null, tie]);
    expect(second!.notes.map((n) => n.tieBack)).toEqual([null, tie]);
    expect(first!.notes.every((n) => n.tieBack === null)).toBe(true);
  });

  it("音高の違う音を結んだタイは、空いている音につながる", () => {
    const { staves } = linked({
      chords: [
        { tick: 0, notes: [c4, e4] },
        { tick: 480, notes: [c4, g4] },
      ],
      ties: [
        { startTick: 0, endTick: 480, startPitch: 60, endPitch: 60 },
        { startTick: 0, endTick: 480, startPitch: 64, endPitch: 62 },
      ],
    });
    const [, second] = staves[0]!.chords;
    expect(second!.notes.map((n) => n.tieBack?.startPitch)).toEqual([60, 64]);
  });

  it("注記を種類ごとに、時間順に分ける", () => {
    const score = linked({
      parts: [{ staffCount: 2 }],
      annotations: [
        { staff: 0, tick: 960, text: "D.S. al Coda" },
        { staff: 1, tick: 480, text: "rit." },
        { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
        { staff: 0, tick: 0, text: "pizz." },
        { staff: 0, tick: 480, text: "mf" },
        { tick: 0, text: " A ", kind: "rehearsal" },
      ],
    });
    const [top, bottom] = score.staves;
    expect(score.tempos).toMatchObject([{ bpm: 120, word: "allegro", staff: { index: 0 } }]);
    expect(score.tempoChanges).toMatchObject([{ text: "rit.", change: "gradual", tick: 480 }]);
    expect(score.repeats.map((r) => r.mark)).toEqual(["dal-segno", "al-coda"]);
    expect(score.rehearsals).toMatchObject([{ label: "A", staff: null }]);
    expect(score.texts.filter((t) => t.looksDynamic).map((t) => t.text)).toEqual(["mf"]);
    expect(top!.marks.map((m) => m.technique)).toEqual([null, "pizz", null, null]);
    expect(bottom!.marks.map((m) => m.text)).toEqual(["rit."]);
  });

  it("楽譜全体に付いた強弱記号は、どの譜表にも効くが、どの譜表にも書かれていない", () => {
    const { staves } = linked({
      parts: [{}, {}],
      annotations: [
        { staff: 0, tick: 480, text: "f espr.", kind: "dynamic" },
        { tick: 0, text: "cresc.", kind: "dynamic" },
      ],
    });
    const texts = (list: ReadonlyArray<{ text: string }>) => list.map((d) => d.text);
    expect(staves.map((s) => texts(s.dynamics))).toEqual([["f espr."], []]);
    expect(staves.map((s) => texts(s.dynamicsInEffect))).toEqual([
      ["cresc.", "f espr."],
      ["cresc."],
    ]);
    expect(staves[0]!.dynamicsInEffect).toMatchObject([
      { mark: null, change: "crescendo" },
      { mark: "f", modifier: "espr.", change: null },
    ]);
  });
});

describe("buildScore が補う小節", () => {
  it("要素が指す番号まで補い、最初の要素の位置から始める", () => {
    const { measures } = buildScore({
      chords: [{ tick: 0 }, { tick: 960, measure: 3 }],
      rests: [{ tick: 480, measure: 2 }],
    });
    expect(measures.map((m) => m.startTick)).toEqual([0, 480, 960]);
    expect(measures[0]).toMatchObject({ serial: 1, label: "1", timeSignature: null });
  });

  it("指されていない小節は、前後の小節のあいだを等分した位置に置く", () => {
    const { measures } = buildScore({ chords: [{ tick: 0 }, { tick: 1440, measure: 4 }] });
    expect(measures.map((m) => m.startTick)).toEqual([0, 480, 960, 1440]);
  });

  it("何も書かなくても 1 小節ある", () => {
    expect(buildScore({}).measures).toHaveLength(1);
  });
});
