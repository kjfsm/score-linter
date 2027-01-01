import { defineRule } from "../engine.ts";
import { ticksOfSpan } from "./support/common.ts";

export const duplicateSlur = defineRule({
  id: "duplicate-slur",
  meta: {
    name: "重複したスラー",
    description: "同じ範囲に重ねて掛けたスラーを検出",
    category: "slur-tie",
    severity: "info",
    tier: "recommended",
    docs: "同じ声部の同じ範囲にスラーが 2 本掛かっている",
  },
  options: {},
  messages: {
    duplicate: "同じ範囲にスラーが重ねて掛かっています",
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480 }],
          slurs: [
            { startTick: 0, endTick: 480 },
            { startTick: 0, endTick: 480 },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480 }],
          slurs: [
            { startTick: 0, endTick: 480 },
            { voice: 1, startTick: 0, endTick: 480 },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      const seen = new Set<string>();
      for (const slur of staff.slurs) {
        const key = `${slur.voice}:${slur.start.tick}:${slur.end.tick}`;
        if (seen.has(key)) {
          report({ at: slur.start, messageId: "duplicate", detail: ticksOfSpan(slur) });
        }
        seen.add(key);
      }
    }
  },
});
