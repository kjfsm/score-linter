import { defineRule } from "../engine.ts";
import { scoreWide } from "./support/common.ts";

export const rehearsalMarkPosition = defineRule({
  id: "rehearsal-mark-position",
  meta: {
    name: "リハーサルマークの位置",
    description: "小節の頭に無いリハーサルマークを検出",
    category: "notation",
    severity: "info",
    tier: "pedantic",
    docs: "リハーサルマークが小節の頭に無い",
  },
  options: {},
  messages: {
    notAtStart: ({ label }: { label: string }) =>
      `リハーサルマーク「${label}」が小節の頭にありません`,
  },
  examples: {
    invalid: [
      {
        score: {
          measures: [{}, {}],
          chords: [{ tick: 0 }],
          annotations: [{ tick: 2400, text: "A", kind: "rehearsal" }],
        },
      },
    ],
    valid: [
      {
        score: {
          measures: [{}, {}],
          chords: [{ tick: 0 }],
          annotations: [{ tick: 1920, text: "A", kind: "rehearsal" }],
        },
      },
    ],
  },
  run({ score, report }) {
    const seen = new Set<number>();
    for (const mark of score.rehearsals) {
      const { tick, measure } = mark;
      if (seen.has(tick)) {
        continue;
      }
      seen.add(tick);
      if (measure.startTick === tick) {
        continue;
      }
      report({
        at: scoreWide(mark),
        messageId: "notAtStart",
        data: { label: mark.label },
        detail: { measureStartTick: measure.startTick },
      });
    }
  },
});
