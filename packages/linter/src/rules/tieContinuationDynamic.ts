import { defineRule } from "../engine.ts";
import { isTiedFromPrevious } from "./support/common.ts";

export const tieContinuationDynamic = defineRule({
  id: "tie-continuation-dynamic",
  meta: {
    name: "タイで続く音の強弱記号",
    description: "タイで続くだけの音（新しく弾かない音）に付いた強弱記号を検出",
    category: "dynamics",
    // 持続中の強弱の変化として意図して書くこともある
    severity: "info",
    tier: "pedantic",
    docs: "タイで続くだけの音（新しく弾かない音）に強弱記号が付いている",
  },
  options: {},
  messages: {
    onContinuation: ({ text }: { text: string }) =>
      `強弱記号 "${text}" がタイで続くだけの音に付いています`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [
            {
              staff: 0,
              tick: 480,
              notes: [{ pitch: 60, tpc: 14, line: 0, accidentalShown: false }],
            },
          ],
          ties: [{ staff: 0, startTick: 0, endTick: 480, startPitch: 60, endPitch: 60 }],
          annotations: [{ staff: 0, tick: 480, measure: 1, text: "p", kind: "dynamic" }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [
            {
              staff: 0,
              tick: 480,
              notes: [{ pitch: 60, tpc: 14, line: 0, accidentalShown: false }],
            },
          ],
          annotations: [{ staff: 0, tick: 480, measure: 1, text: "p", kind: "dynamic" }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      if (staff.ties.length === 0) {
        continue;
      }
      for (const dynamic of staff.dynamics) {
        // 持続音の上で cresc. や dim. を始めるのは正しい書き方
        if (dynamic.change !== null) {
          continue;
        }
        const chords = staff.chords.filter((c) => c.tick === dynamic.tick);
        if (chords.length > 0 && chords.every(isTiedFromPrevious)) {
          report({ at: dynamic, messageId: "onContinuation", data: { text: dynamic.text } });
        }
      }
    }
  },
});
