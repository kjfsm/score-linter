import type { Score } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { ticksOfSpan } from "./support/common.ts";

/** 楽譜の中で最も後ろにある要素（音符・休符・小節線・注記）の tick。 */
function lastTickOf(score: Score): number {
  let last = 0;
  const see = (items: ReadonlyArray<{ tick: number }>) => {
    last = Math.max(last, items[items.length - 1]?.tick ?? 0);
  };
  for (const staff of score.staves) {
    see(staff.barlines);
    see(staff.marks);
    for (const voice of staff.voices) {
      see(voice.events);
    }
  }
  return last;
}

export const hairpinTargetDynamic = defineRule({
  id: "hairpin-target-dynamic",
  meta: {
    name: "ヘアピンの到達先ダイナミクス",
    description: "ヘアピンの到達先にダイナミクスが無い箇所を検出",
    category: "dynamics",
    severity: "info",
    tier: "recommended",
    docs: "crescendo/diminuendo の終端に到達先のダイナミクスが無い（曲尾のヘアピンは除外）",
  },
  options: {},
  messages: {
    missing: "ヘアピンの到達先にダイナミクスがありません",
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480 }, { tick: 960 }],
          hairpins: [{ startTick: 0, endTick: 480 }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }, { tick: 480 }, { tick: 960 }],
          annotations: [{ staff: 0, tick: 480, measure: 2, text: "ff", kind: "dynamic" }],
          hairpins: [{ startTick: 0, endTick: 480 }],
        },
      },
    ],
  },
  run({ score, report }) {
    const last = lastTickOf(score);
    for (const staff of score.staves) {
      for (const hairpin of staff.hairpins) {
        const { end } = hairpin;
        if (staff.dynamicsInEffect.some((d) => d.tick === end.tick)) {
          continue;
        }
        // 曲尾まで伸びるヘアピン（dim. al niente など）は到達先を持たないのが普通
        if (end.tick >= last) {
          continue;
        }
        report({ at: end, messageId: "missing", detail: ticksOfSpan(hairpin) });
      }
    }
  },
});
