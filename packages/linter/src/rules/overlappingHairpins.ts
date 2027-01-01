import type { Hairpin } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { ticksOfSpan } from "./support/common.ts";

export const overlappingHairpins = defineRule({
  id: "overlapping-hairpins",
  meta: {
    name: "重なったヘアピン",
    description: "同じ譜表で前のヘアピンが終わる前に始まるヘアピンを検出",
    category: "dynamics",
    severity: "warning",
    tier: "recommended",
    docs: "同じ譜表で前のヘアピンが終わる前に次のヘアピンが始まっている",
  },
  options: {},
  messages: {
    overlapping: "前のヘアピンが終わる前に次のヘアピンが始まっています",
  },
  examples: {
    invalid: [
      {
        score: {
          hairpins: [
            { staff: 0, startTick: 0, endTick: 960 },
            { staff: 0, startTick: 480, endTick: 1440 },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          hairpins: [
            { staff: 0, startTick: 0, endTick: 960 },
            { staff: 0, startTick: 960, endTick: 1440 },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      let previous: Hairpin | null = null;
      for (const hairpin of staff.hairpins) {
        const { start, end } = hairpin;
        if (previous && start.tick < previous.end.tick) {
          report({
            at: start,
            messageId: "overlapping",
            detail: {
              previousStartTick: previous.start.tick,
              previousEndTick: previous.end.tick,
              ...ticksOfSpan(hairpin),
            },
          });
        }
        if (!previous || end.tick > previous.end.tick) {
          previous = hairpin;
        }
      }
    }
  },
});
