import { defineRule } from "../engine.ts";

export const finalBarline = defineRule({
  id: "final-barline",
  meta: {
    name: "終止線の確認",
    description: "曲末の最終小節線が終止線でない箇所を検出",
    category: "notation",
    severity: "info",
    tier: "recommended",
    docs: "曲末の最終 barline が終止線になっているか",
  },
  options: {},
  messages: {
    notFinal: "曲末が終止線になっていません",
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          barlines: [{ tick: 1920, measure: 4, kind: "other" }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }],
          barlines: [{ tick: 1920, measure: 4, kind: "final" }],
        },
      },
    ],
  },
  run({ score, report }) {
    // 小節線は全パートで揃うので、最上段だけを見て重複して報告しない
    const barlines = score.staves[0]?.barlines ?? [];
    const last = barlines[barlines.length - 1];
    if (last && last.kind !== "final") {
      report({ at: last, messageId: "notFinal" });
    }
  },
});
