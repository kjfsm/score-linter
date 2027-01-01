import type { VoiceEvent } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { topTempos } from "./support/tempo.ts";

export const openingTempo = defineRule({
  id: "opening-tempo",
  meta: {
    name: "冒頭テンポ表記",
    description: "曲頭のテンポ表記の欠落を検出",
    category: "tempo",
    severity: "error",
    tier: "recommended",
    docs: "曲頭にテンポ表記があるか",
  },
  options: {},
  messages: {
    missing: "冒頭にテンポ表記がありません",
  },
  examples: {
    invalid: [{ score: { chords: [{ tick: 0 }] } }],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }],
          annotations: [{ tick: 0, text: "Allegro", kind: "tempo", bpm: 120 }],
        },
      },
    ],
  },
  run({ score, report }) {
    let first: VoiceEvent | null = null;
    for (const { events } of score.staves[0]?.voices ?? []) {
      const head = events[0];
      if (head && (!first || head.tick < first.tick)) {
        first = head;
      }
    }
    if (!first) {
      return;
    }
    const { tick } = first;
    if (!topTempos(score).some((t) => t.tick <= tick)) {
      report({ at: first, messageId: "missing" });
    }
  },
});
