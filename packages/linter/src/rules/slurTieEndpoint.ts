import { defineRule } from "../engine.ts";
import { isTiedFromPrevious, isTiedToNext, ticksOfSpan } from "./support/common.ts";

export const slurTieEndpoint = defineRule({
  id: "slur-tie-endpoint",
  meta: {
    name: "タイの途中のスラー端点",
    description: "タイで続く音から始まる・タイの途中で終わるスラーを検出",
    category: "slur-tie",
    severity: "info",
    tier: "nursery",
    docs: "スラーがタイで続く音から始まる、またはタイの途中で終わる",
  },
  options: {},
  messages: {
    startsOnContinuation: "スラーがタイで続く音から始まっています。タイの最初の音から始めます",
    endsInsideTie: "スラーがタイの途中で終わっています。タイの最後の音まで掛けます",
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [
            { tick: 0, notes: [{ pitch: 60, tpc: 14, line: 0, accidentalShown: false }] },
            { tick: 480, notes: [{ pitch: 60, tpc: 14, line: 0, accidentalShown: false }] },
            { tick: 960, notes: [{ pitch: 62, tpc: 16, line: 0, accidentalShown: false }] },
          ],
          ties: [{ startTick: 0, endTick: 480, startPitch: 60, endPitch: 60 }],
          slurs: [{ startTick: 480, endTick: 960 }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [
            { tick: 0, notes: [{ pitch: 60, tpc: 14, line: 0, accidentalShown: false }] },
            { tick: 480, notes: [{ pitch: 60, tpc: 14, line: 0, accidentalShown: false }] },
            { tick: 960, notes: [{ pitch: 62, tpc: 16, line: 0, accidentalShown: false }] },
          ],
          ties: [{ startTick: 0, endTick: 480, startPitch: 60, endPitch: 60 }],
          slurs: [{ startTick: 0, endTick: 960 }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      for (const slur of staff.slurs) {
        const { start, end } = slur;
        // 単一音のスラーは slur-single-note が受け持つ
        if (start.tick === end.tick) {
          continue;
        }
        // 和音の一部だけがタイで続くなら、残りの音はそこで新しく弾かれる
        if (start.chord && isTiedFromPrevious(start.chord)) {
          report({
            at: start,
            messageId: "startsOnContinuation",
            detail: { ...ticksOfSpan(slur), endpoint: "start" },
          });
        }
        if (end.chord && isTiedToNext(end.chord)) {
          report({
            at: end,
            messageId: "endsInsideTie",
            detail: { ...ticksOfSpan(slur), endpoint: "end" },
          });
        }
      }
    }
  },
});
