import { tpcToName } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { keyLabel } from "./support/spelling.ts";

/**
 * 調号から五度圏でこれより離れた綴りは、異名同音で書いたほうが読みやすい。5 にすると、
 * ホ長調の B#（導音）は範囲に入り、ハ長調の B#・Cb は外れる。
 */
const SPELLING_REACH = 5;

export const extremeSpelling = defineRule({
  id: "extreme-spelling",
  meta: {
    name: "調から遠い綴り",
    description: "調号から遠い綴り（ハ長調の B#・Cb・重嬰・重変など）を検出",
    category: "notation",
    severity: "info",
    tier: "nursery",
    docs: "調号から遠い綴り（ハ長調の B♯・C♭・重嬰・重変など）。異名同音で書くと読みやすい",
  },
  options: {},
  messages: {
    far: ({ name, key }: { name: string; key: string }) =>
      `${name} は調号（${key}）から遠い綴りです。異名同音で書くと読みやすくなります`,
  },
  examples: {
    invalid: [
      {
        score: {
          keySignatures: [{ tick: 0, fifths: 0 }],
          chords: [{ tick: 0, notes: [{ pitch: 59, tpc: 7, line: 0, accidentalShown: true }] }],
        },
      },
    ],
    valid: [
      {
        score: {
          keySignatures: [{ tick: 0, fifths: 4 }],
          chords: [{ tick: 0, notes: [{ pitch: 60, tpc: 26, line: 0, accidentalShown: true }] }],
        },
      },
    ],
  },
  run({ score, report }) {
    for (const staff of score.staves) {
      const seen = new Set<string>();
      let nextKey = 0;
      let fifths: number | null = null;
      for (const chord of staff.chords) {
        for (; (staff.keySignatures[nextKey]?.tick ?? Infinity) <= chord.tick; nextKey++) {
          fifths = staff.keySignatures[nextKey]!.fifths;
        }
        if (fifths === null) {
          continue;
        }
        // 調の幹音は tpc で 13+fifths（F の位置）から 19+fifths（B の位置）に並ぶ
        const low = 13 + fifths - SPELLING_REACH;
        const high = 19 + fifths + SPELLING_REACH;
        for (const { tpc } of chord.notes) {
          if (tpc >= low && tpc <= high) {
            continue;
          }
          const dedupe = `${chord.measure.serial}:${tpc}`;
          if (seen.has(dedupe)) {
            continue;
          }
          seen.add(dedupe);
          report({
            at: chord,
            messageId: "far",
            data: { name: tpcToName(tpc), key: keyLabel(fifths) },
            detail: { tpc, fifths },
          });
        }
      }
    }
  },
});
