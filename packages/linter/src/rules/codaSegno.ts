import type { Repeat, RepeatMark } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import { scoreWide } from "./support/common.ts";

export const codaSegno = defineRule({
  id: "coda-segno",
  meta: {
    name: "コーダ/セーニョ整合性",
    description: "D.S./D.C.とSegno/Coda/Fineの対応漏れを検出",
    category: "notation",
    severity: "error",
    tier: "recommended",
    docs: "`D.S.`/`D.C.` と `Segno`/`Coda`/`Fine` の対応（参照先マークの欠落）",
  },
  options: {},
  messages: {
    segnoMissing: ({ text }: { text: string }) =>
      `"${text}" がありますが、対応する Segno マークが見つかりません`,
    codaMissing: ({ text }: { text: string }) =>
      `"${text}" がありますが、対応する Coda マークが見つかりません`,
    alCodaMissing:
      'Coda マークがありますが、"al Coda" を参照する記号（D.S./D.C. al Coda）が見つかりません',
    fineMissing: ({ text }: { text: string }) =>
      `"${text}" がありますが、対応する Fine マークが見つかりません`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }],
          annotations: [{ tick: 960, measure: 3, text: "D.S." }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }],
          annotations: [
            { tick: 480, measure: 2, text: "Segno" },
            { tick: 960, measure: 3, text: "D.S." },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    const first = (mark: RepeatMark): Repeat | undefined =>
      score.repeats.find((r) => r.mark === mark);
    const missing = (
      from: RepeatMark,
      to: RepeatMark,
      messageId: "segnoMissing" | "codaMissing" | "fineMissing",
    ) => {
      const repeat = first(from);
      if (repeat && !first(to)) {
        report({ at: scoreWide(repeat), messageId, data: { text: repeat.text } });
      }
    };
    missing("dal-segno", "segno", "segnoMissing");
    missing("al-coda", "coda", "codaMissing");
    missing("al-fine", "fine", "fineMissing");

    const coda = first("coda");
    if (coda && !first("al-coda")) {
      report({ at: scoreWide(coda), messageId: "alCodaMissing" });
    }
  },
});
