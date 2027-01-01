import { defineRule } from "../engine.ts";
import { restOnlyEndpoints, ticksOfSpan } from "./support/common.ts";

export const hairpinOnRest = defineRule({
  id: "hairpin-on-rest",
  meta: {
    name: "休符上のヘアピン端点",
    description: "ヘアピンの端点が休符上にある箇所を検出",
    category: "dynamics",
    // slur-on-rest（warning）とわざと非対称。休符に掛かるスラーは明確な誤りだが、
    // ヘアピンの端点が休符上に来るのは実務では珍しくない。
    severity: "info",
    tier: "pedantic",
    docs: "ヘアピン(cresc./dim.)の端点が休符上にある（同 tick に音符があれば許容）",
  },
  options: {},
  messages: {
    onRest: ({ endpoint }: { endpoint: string }) => `ヘアピンの${endpoint}端点が休符上にあります`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          rests: [{ tick: 480 }],
          hairpins: [{ startTick: 0, endTick: 480 }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480 }],
          hairpins: [{ startTick: 0, endTick: 480 }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      for (const { at, endpoint, span } of restOnlyEndpoints(staff, staff.hairpins)) {
        report({
          at,
          messageId: "onRest",
          data: { endpoint },
          detail: { kind: "hairpin", ...ticksOfSpan(span) },
        });
      }
    }
  },
});
