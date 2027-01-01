import type { Technique } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { ticksOf } from "./support/common.ts";

/** 休符に付いていたらおかしい奏法の指示。 */
const NOT_ON_REST = new Set<Technique>([
  "pizz",
  "arco",
  "con-sord",
  "senza-sord",
  "sul-tasto",
  "sul-pont",
  "col-legno",
  "solo",
  "tutti",
  "div",
  "unis",
  "ord",
]);

export const restAnnotation = defineRule({
  id: "rest-annotation",
  meta: {
    name: "休符アノテーション",
    description: "休符位置の不適切な注記を検出",
    category: "notation",
    severity: "error",
    tier: "recommended",
    docs: "休符の位置に演奏技法テキストが付与されていないか（ダイナミクスは info）",
  },
  options: {},
  messages: {
    onRest: ({ text }: { text: string }) => `休符に不受理の注記 "${text}" が付与されています`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          rests: [{ tick: 480, measure: 2 }],
          annotations: [{ staff: 0, tick: 480, measure: 2, text: "pizz." }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }],
          annotations: [{ staff: 0, tick: 0, text: "pizz." }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      const rests = ticksOf(staff, "rest");
      for (const mark of staff.marks) {
        if (!rests.has(mark.tick)) {
          continue;
        }
        const data = { text: mark.text };
        if (mark.kind === "dynamic") {
          // 休符への強弱記号は音の受け渡しの表現として使われることもある
          report({ at: mark, messageId: "onRest", data, severity: "info" });
        } else if (mark.kind === "text" && mark.technique && NOT_ON_REST.has(mark.technique)) {
          report({ at: mark, messageId: "onRest", data });
        }
      }
    }
  },
});
