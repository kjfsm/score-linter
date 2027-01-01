import type { Score as MsScore } from "@score-linter/musescore-plugin-kit";
import {
  QUARTER,
  testChord,
  testMeasure,
  testRest,
} from "@score-linter/musescore-plugin-kit/testing";
import type { TestSegment } from "@score-linter/musescore-plugin-kit/testing";

// reader-musicxml/tests/fixtures/duet.musicxml と同じ楽譜を、MuseScore のプラグイン API の形で組んだもの。
export { testHost as host } from "@score-linter/musescore-plugin-kit/testing";

const BarLineType = { NORMAL: 200, END: 206 };
const Key = { C: 307 };

/** duet.musicxml と同じ楽譜を、MuseScore のプラグイン API の形で組む。 */
export function duetScore(): MsScore {
  const barline = (tick: number, type: number): TestSegment => ({
    tick,
    slots: [
      { track: 0, element: { name: "BarLine", barlineType: type } },
      { track: 4, element: { name: "BarLine", barlineType: type } },
    ],
  });
  const q = QUARTER;

  // システムの頭の調号は生成されたもので、読まない
  const keySig = (tick: number, generated: boolean): TestSegment => ({
    tick,
    slots: [
      { track: 0, element: { name: "KeySig", actualKey: Key.C, generated } },
      { track: 4, element: { name: "KeySig", actualKey: Key.C, generated } },
    ],
  });

  const m1 = testMeasure(0, [
    keySig(0, false),
    {
      tick: 0,
      annotations: [
        { name: "Tempo", plainText: "Allegro", track: 0, tempo: 2 },
        { name: "Dynamic", plainText: "dynamicForte", track: 0 },
        { name: "StaffText", plainText: "pizz.", track: 0 },
        { name: "Dynamic", plainText: "dynamicMezzodynamicForte", track: 4 },
      ],
      slots: [
        {
          track: 0,
          element: testChord(q, { pitch: 60, tpc: 14, line: 10, slur: { ticks: 3 * q } }, 0),
        },
        { track: 4, element: testChord(4 * q, { pitch: 60, tpc: 14, line: 10 }, 0) },
      ],
    },
    {
      tick: q,
      slots: [
        {
          track: 0,
          element: testChord(q, { pitch: 62, tpc: 16, line: 9, articulations: ["Staccato"] }, q),
        },
      ],
    },
    {
      tick: 2 * q,
      slots: [
        {
          track: 0,
          element: testChord(q, { pitch: 63, tpc: 11, line: 8, accidental: true }, 2 * q),
        },
      ],
    },
    {
      tick: 3 * q,
      slots: [{ track: 0, element: testChord(q, { pitch: 65, tpc: 13, line: 7 }, 3 * q) }],
    },
    barline(4 * q, BarLineType.NORMAL),
  ]);

  const m2 = testMeasure(1, [
    keySig(4 * q, true),
    {
      tick: 4 * q,
      slots: [
        {
          track: 0,
          element: testChord(
            2 * q,
            {
              pitch: 64,
              tpc: 18,
              line: 8,
              hairpin: { ticks: 4 * q },
              tie: { endTick: 6 * q, startPitch: 64, endPitch: 64 },
            },
            4 * q,
          ),
        },
        {
          track: 4,
          element: testChord(
            2 * q,
            {
              pitch: 55,
              tpc: 15,
              line: 13,
              tie: { endTick: 6 * q, startPitch: 55, endPitch: 57 },
            },
            4 * q,
          ),
        },
      ],
    },
    {
      tick: 6 * q,
      slots: [
        { track: 0, element: testChord(2 * q, { pitch: 64, tpc: 18, line: 8 }, 6 * q) },
        { track: 4, element: testChord(2 * q, { pitch: 57, tpc: 17, line: 12 }, 6 * q) },
      ],
    },
    barline(8 * q, BarLineType.NORMAL),
  ]);

  const m3 = testMeasure(2, [
    {
      tick: 8 * q,
      annotations: [
        { name: "StaffText", plainText: "arco", track: 0 },
        { name: "Fermata", track: 4 },
      ],
      slots: [
        { track: 0, element: testChord(2 * q, { pitch: 67, tpc: 15, line: 6 }, 8 * q) },
        { track: 4, element: testChord(4 * q, { pitch: 60, tpc: 14, line: 10 }, 8 * q) },
      ],
    },
    {
      tick: 10 * q,
      annotations: [{ name: "Fermata", track: 0 }],
      slots: [{ track: 0, element: testRest(2 * q) }],
    },
    barline(12 * q, BarLineType.END),
  ]);

  m1.nextMeasure = m2;
  m2.nextMeasure = m3;

  return {
    nstaves: 2,
    parts: [
      { startTrack: 0, endTrack: 4, longName: "Violin I" },
      { startTrack: 4, endTrack: 8, longName: "Violin II" },
    ],
    staves: [],
    firstMeasure: m1,
  } as unknown as MsScore;
}
