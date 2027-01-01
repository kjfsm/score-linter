import type { Chord } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";

export const dynamicAfterRest = defineRule({
  id: "dynamic-after-rest",
  meta: {
    name: "休みのあとの強弱記号",
    description: "長く休んだあとの入りで強弱記号を言い直していない箇所を検出",
    category: "dynamics",
    severity: "info",
    tier: "nursery",
    docs: "長く休んだあとの入りで強弱記号を言い直していない（休みの長さを設定可、後述）",
  },
  // オプションの型に数値が無いので、休みの長さは選択肢から選ばせる
  options: {
    restMeasures: {
      type: "select",
      label: "休みの長さ",
      description: "この小節数以上、音の無い小節が続いたあとの入りを見る",
      choices: [
        { value: "2", label: "2 小節" },
        { value: "4", label: "4 小節" },
        { value: "8", label: "8 小節" },
      ],
      default: "4",
    },
  },
  messages: {
    missing: ({ restMeasures }: { restMeasures: number }) =>
      `${restMeasures} 小節休んだあとの入りに強弱記号がありません`,
  },
  examples: {
    invalid: [
      {
        score: {
          measures: Array.from({ length: 12 }, () => ({})),
          chords: [
            { staff: 0, tick: 0 },
            { staff: 0, tick: 9600 },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          measures: Array.from({ length: 12 }, () => ({})),
          chords: [
            { staff: 0, tick: 0 },
            { staff: 0, tick: 9600 },
          ],
          annotations: [{ staff: 0, tick: 9600, measure: 6, text: "p", kind: "dynamic" }],
        },
      },
    ],
  },
  run({ score, options, report }) {
    const threshold = Number(options.restMeasures);
    for (const staff of score.staves) {
      const dynamics = staff.dynamicsInEffect.filter((d) => d.change === null);
      let previous: Chord | null = null;
      for (const chord of staff.chords) {
        const previousMeasure = previous?.measure.serial;
        previous = chord;
        if (previousMeasure === undefined) {
          continue;
        }
        const restMeasures = chord.measure.serial - previousMeasure - 1;
        if (restMeasures < threshold) {
          continue;
        }
        // 通し番号は 1 始まりなので、この添字は休みの最初の小節を指す
        const restStart = score.measures[previousMeasure]!.startTick;
        if (dynamics.some((d) => d.tick >= restStart && d.tick <= chord.tick)) {
          continue;
        }
        report({
          at: chord,
          messageId: "missing",
          data: { restMeasures },
          detail: { restMeasures, previousMeasure },
        });
      }
    }
  },
});
