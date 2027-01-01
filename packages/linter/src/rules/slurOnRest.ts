import { defineRule } from "../engine.ts";
import { restOnlyEndpoints, ticksOfSpan } from "./support/common.ts";

export const slurOnRest = defineRule({
  id: "slur-on-rest",
  meta: {
    name: "休符上のスラー端点",
    description: "スラーの端点が休符上にある箇所を検出",
    category: "slur-tie",
    severity: "warning",
    tier: "recommended",
    docs: "スラーの端点が休符上にある（同 tick に音符があれば許容）",
  },
  options: {},
  messages: {
    onRest: ({ endpoint }: { endpoint: string }) => `スラーの${endpoint}端点が休符上にあります`,
  },
  examples: {
    invalid: [
      {
        score: {
          rests: [{ tick: 0 }],
          chords: [{ tick: 480 }],
          slurs: [{ startTick: 0, endTick: 480 }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480 }],
          slurs: [{ startTick: 0, endTick: 480 }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      for (const { at, endpoint, span } of restOnlyEndpoints(staff, staff.slurs)) {
        report({
          at,
          messageId: "onRest",
          data: { endpoint },
          detail: { kind: "slur", ...ticksOfSpan(span) },
        });
      }
    }
  },
});
