import { defineRule } from "../engine.ts";

export const tiePitchMismatch = defineRule({
  id: "tie-pitch-mismatch",
  meta: {
    name: "異音程のタイ",
    description: "異なる音高をタイで結んでいる箇所を検出",
    category: "slur-tie",
    severity: "warning",
    tier: "recommended",
    docs: "異なる音高をタイで結んでいる（スラーの書き間違いの可能性）",
  },
  options: {},
  messages: {
    mismatch: ({ startPitch, endPitch }: { startPitch: number; endPitch: number }) =>
      `異なる音高がタイで結ばれています（${startPitch}→${endPitch}）。スラーの書き間違いの可能性があります`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          ties: [{ startTick: 0, endTick: 480, startPitch: 60, endPitch: 62 }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }],
          ties: [{ startTick: 0, endTick: 480, startPitch: 60, endPitch: 60 }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      for (const { start, startPitch, endPitch } of staff.ties) {
        if (startPitch === null || endPitch === null || startPitch === endPitch) {
          continue;
        }
        const pitches = { startPitch, endPitch };
        report({ at: start, messageId: "mismatch", data: pitches, detail: pitches });
      }
    }
  },
});
