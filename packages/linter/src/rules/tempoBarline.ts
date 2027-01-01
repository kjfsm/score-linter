import type { Measure, Tempo } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { topTempos } from "./support/tempo.ts";

export const tempoBarline = defineRule({
  id: "tempo-barline",
  meta: {
    name: "テンポ変更と複縦線",
    description: "テンポ変更前に複縦線が無い箇所を検出",
    category: "tempo",
    severity: "info",
    tier: "pedantic",
    docs: "テンポ変更前の小節に複縦線があるか",
  },
  options: {},
  messages: {
    missing: ({ text }: { text: string }) => `テンポ変更（${text}）の前の小節に複縦線がありません`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480, measure: 2 }, { tick: 960, measure: 3 }],
          annotations: [
            { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
            { staff: 0, measure: 3, tick: 960, text: "Presto", kind: "tempo", bpm: 180 },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480, measure: 2 }, { tick: 960, measure: 3 }],
          barlines: [{ tick: 958, measure: 2, kind: "double" }],
          annotations: [
            { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
            { staff: 0, measure: 3, tick: 960, text: "Presto", kind: "tempo", bpm: 180 },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    const staff = score.staves[0];
    if (!staff) {
      return;
    }
    const kindByMeasure = new Map(staff.barlines.map((b) => [b.measure, b.kind] as const));
    const hasDoubleBefore = ({ tick }: Tempo, previous: Measure | undefined): boolean => {
      if (previous && kindByMeasure.get(previous) === "double") {
        return true;
      }
      const before = staff.barlines.filter((b) => b.tick < tick);
      return before[before.length - 1]?.kind === "double";
    };

    let previous: Tempo | null = null;
    for (const tempo of topTempos(score)) {
      const last: Tempo | null = previous;
      if (last?.tick === tempo.tick) {
        continue;
      }
      previous = tempo;
      if (!last || (tempo.bpm !== null && tempo.bpm === last.bpm)) {
        continue;
      }
      const previousMeasure = score.measures[tempo.measure.serial - 2];
      if (hasDoubleBefore(tempo, previousMeasure)) {
        continue;
      }
      report({
        at: { tick: tempo.tick, measure: previousMeasure ?? tempo.measure, staff },
        messageId: "missing",
        data: { text: tempo.text },
      });
    }
  },
});
