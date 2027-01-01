import type { Barline } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";

export const repeatBarlineMatch = defineRule({
  id: "repeat-barline-match",
  meta: {
    name: "リピート小節線の対応",
    description: "リピート開始に対応する終了が無い箇所を検出",
    category: "notation",
    severity: "warning",
    tier: "recommended",
    docs: "リピート開始(‖:)に対応する終了(:‖)が無い（終了のみは曲頭反復として許容）",
  },
  options: {},
  messages: {
    unclosed: "リピート開始に対応する終了リピートがありません",
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          barlines: [{ tick: 0, measure: 1, kind: "repeat-start" }],
        },
      },
    ],
    valid: [
      {
        score: {
          barlines: [
            { tick: 0, measure: 1, kind: "repeat-start" },
            { tick: 1920, measure: 2, kind: "repeat-end" },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    // 終了リピートだけなら曲頭からの反復として正しい。開いたまま閉じない開始だけを報告する。
    let open: Barline | null = null;
    for (const bar of score.staves[0]?.barlines ?? []) {
      if (bar.kind === "repeat-start") {
        if (open) {
          report({ at: open, messageId: "unclosed" });
        }
        open = bar;
      } else if (bar.kind === "repeat-end") {
        open = null;
      } else if (bar.kind === "repeat-both") {
        open = bar;
      }
    }
    if (open) {
      report({ at: open, messageId: "unclosed" });
    }
  },
});
