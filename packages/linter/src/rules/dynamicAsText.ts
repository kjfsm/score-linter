import { defineRule } from "../engine.ts";

export const dynamicAsText = defineRule({
  id: "dynamic-as-text",
  meta: {
    name: "テキストで書いた強弱記号",
    description: "強弱記号ではなく普通のテキストで書いた強弱記号を検出",
    category: "dynamics",
    severity: "warning",
    tier: "recommended",
    docs: "「f」「mp」などを強弱記号ではなく普通のテキストで書いている（再生に反映されない）",
  },
  options: {},
  messages: {
    asText: ({ text }: { text: string }) =>
      `"${text}" が普通のテキストで書かれています。強弱記号として入れないと再生に反映されません`,
  },
  examples: {
    invalid: [{ score: { annotations: [{ staff: 0, tick: 480, text: "mf" }] } }],
    valid: [{ score: { annotations: [{ staff: 0, tick: 480, text: "più f" }] } }],
  },
  run({ score, report }) {
    for (const mark of score.texts) {
      if (mark.looksDynamic) {
        report({ at: mark, messageId: "asText", data: { text: mark.text } });
      }
    }
  },
});
