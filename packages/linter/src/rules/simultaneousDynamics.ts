import type { Dynamic } from "@score-linter/score-model";
import { normalizeText } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";

export const simultaneousDynamics = defineRule({
  id: "simultaneous-dynamics",
  meta: {
    name: "同時ダイナミクスの衝突",
    description: "同じ位置で強弱記号が矛盾する箇所を検出",
    category: "dynamics",
    severity: "warning",
    tier: "recommended",
    docs: "同じ位置に異なる強弱記号が同時に付いている",
  },
  options: {},
  messages: {
    conflicting: ({ texts }: { texts: string }) =>
      `同じ位置に異なるダイナミクスが同時に付いています（${texts}）`,
  },
  examples: {
    invalid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, text: "f", kind: "dynamic" },
            { staff: 0, tick: 0, text: "p", kind: "dynamic" },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, text: "f", kind: "dynamic" },
            { staff: 0, tick: 0, text: "f espr.", kind: "dynamic" },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    // 修飾語は比べない。「f」と「f espr.」が同じ位置にあるのは衝突ではない。
    const identity = (d: Dynamic) =>
      d.mark === null ? `text:${normalizeText(d.text)}` : `mark:${d.mark}`;
    for (const staff of score.staves) {
      const byTick = new Map<number, Array<Dynamic>>();
      for (const dynamic of staff.dynamics) {
        const group = byTick.get(dynamic.tick);
        if (group) {
          group.push(dynamic);
        } else {
          byTick.set(dynamic.tick, [dynamic]);
        }
      }
      for (const group of byTick.values()) {
        if (new Set(group.map(identity)).size < 2) {
          continue;
        }
        report({
          at: group[0]!,
          messageId: "conflicting",
          data: { texts: group.map((d) => d.text || "(?)").join(" / ") },
          detail: { dynamics: group.map((d) => d.text) },
        });
      }
    }
  },
});
