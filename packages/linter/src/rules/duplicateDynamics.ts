import type { Dynamic, Measure } from "@score-linter/score-model";
import { normalizeText } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import type { MessageFormat } from "../types.ts";

// sf と rf はアクセントとして続けて使われることが多い
const CONSECUTIVE_ALLOWED = new Set(["sf", "rf"]);

export const duplicateDynamics = defineRule({
  id: "duplicate-dynamics",
  meta: {
    name: "重複ダイナミクス",
    description: "同じ強弱記号が変化なく連続する箇所を検出",
    category: "dynamics",
    severity: "info",
    tier: "pedantic",
    docs: "同パートで同じ強弱記号が変化なく連続している箇所（`sf`/`rf` の連続は許可）",
  },
  options: {},
  messages: {
    repeated: ({ text, previous }: { text: string; previous: Measure }, f: MessageFormat) =>
      `${text} が変化なく連続しています（前回: ${f.measure(previous)}）`,
  },
  examples: {
    invalid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, measure: 1, text: "f", kind: "dynamic" },
            { staff: 0, tick: 480, measure: 2, text: "f", kind: "dynamic" },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, measure: 1, text: "f", kind: "dynamic" },
            { staff: 0, tick: 480, measure: 2, text: "p", kind: "dynamic" },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      let previous: Dynamic | null = null;
      // 記号（mark）ではなくテキスト全体で比べる。「f」のあとの「più f」は変化である。
      for (const dynamic of staff.dynamics) {
        const text = normalizeText(dynamic.text);
        const prev: Dynamic | null = previous;
        previous = dynamic;
        if (!prev || text === "" || text !== normalizeText(prev.text)) {
          continue;
        }
        const { mark, modifier } = dynamic;
        if (mark !== null && modifier === "" && CONSECUTIVE_ALLOWED.has(mark)) {
          continue;
        }
        if (staff.hairpins.some((h) => h.start.tick >= prev.tick && h.start.tick < dynamic.tick)) {
          continue;
        }
        report({
          at: dynamic,
          messageId: "repeated",
          data: { text: dynamic.text, previous: prev.measure },
          detail: { previousMeasure: prev.measure.serial },
        });
      }
    }
  },
});
