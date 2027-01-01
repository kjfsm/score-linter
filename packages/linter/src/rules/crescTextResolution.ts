import { defineRule } from "../engine.ts";

export const crescTextResolution = defineRule({
  id: "cresc-text-resolution",
  meta: {
    name: "cresc./dim. の到達先",
    description: "テキスト式cresc./dim.の到達先ダイナミクス欠落を検出",
    category: "dynamics",
    severity: "info",
    tier: "recommended",
    docs: "テキスト式 cresc./dim. の後に到達先の強弱記号が現れない",
  },
  options: {},
  messages: {
    missing: ({ text }: { text: string }) => `"${text}" の後に到達先の強弱記号がありません`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          annotations: [{ staff: 0, tick: 0, measure: 1, text: "cresc.", kind: "dynamic" }],
        },
      },
    ],
    valid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, measure: 1, text: "cresc.", kind: "dynamic" },
            { staff: 0, tick: 480, measure: 1, text: "f", kind: "dynamic" },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      const targets = staff.dynamicsInEffect.filter((d) => d.change === null);
      for (const dynamic of staff.dynamics) {
        if (dynamic.change === null || targets.some((t) => t.tick > dynamic.tick)) {
          continue;
        }
        report({ at: dynamic, messageId: "missing", data: { text: dynamic.text } });
      }
    }
  },
});
