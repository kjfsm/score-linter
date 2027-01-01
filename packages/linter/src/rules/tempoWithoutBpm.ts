import { defineRule } from "../engine.ts";

export const tempoWithoutBpm = defineRule({
  id: "tempo-without-bpm",
  meta: {
    name: "BPM 値なしテンポ",
    description: "BPM値のないテンポ表記を検出",
    category: "tempo",
    severity: "warning",
    tier: "pedantic",
    docs: "テンポ表記に BPM 値が未設定（再生テンポに反映されない）",
  },
  options: {},
  messages: {
    missing: ({ text }: { text: string }) => `テンポ表記 "${text}" に BPM 値が設定されていません`,
  },
  examples: {
    invalid: [{ score: { annotations: [{ staff: 0, tick: 0, text: "Allegro", kind: "tempo" }] } }],
    valid: [
      {
        score: { annotations: [{ staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 }] },
      },
    ],
  },
  run({ score, report }) {
    for (const tempo of score.tempos) {
      if (tempo.bpm === null) {
        report({ at: tempo, messageId: "missing", data: { text: tempo.text || "(無題)" } });
      }
    }
  },
});
