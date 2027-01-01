import { tpcToAlter, tpcToName } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";

function alterName(alter: number): string {
  switch (alter) {
    case 0:
      return "ナチュラル";
    case 1:
      return "シャープ";
    case -1:
      return "フラット";
    case 2:
      return "ダブルシャープ";
    case -2:
      return "ダブルフラット";
    default:
      return "臨時記号";
  }
}

export const courtesyAccidental = defineRule({
  id: "courtesy-accidental",
  meta: {
    name: "親切臨時記号の提案",
    description: "親切臨時記号を付けた方がよい箇所を提案",
    category: "notation",
    severity: "info",
    tier: "pedantic",
    docs: "前小節で臨時記号が付いた音が次小節で記号なしで再び現れる箇所に親切記号を提案",
  },
  options: {},
  messages: {
    suggest: (d: { note: string; alter: string; previousAlter: string }) =>
      `${d.note} に親切のための${d.alter}を補うとよいかもしれません（前の小節で${d.previousAlter}が付いていた音）`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [
            {
              tick: 0,
              measure: 1,
              notes: [{ pitch: 66, tpc: 20, line: 5, accidentalShown: true }],
            },
            {
              tick: 1920,
              measure: 2,
              notes: [{ pitch: 65, tpc: 13, line: 5, accidentalShown: false }],
            },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [
            {
              tick: 0,
              measure: 1,
              notes: [{ pitch: 66, tpc: 20, line: 5, accidentalShown: true }],
            },
            {
              tick: 1920,
              measure: 2,
              notes: [{ pitch: 66, tpc: 20, line: 5, accidentalShown: true }],
            },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    // 前の小節で臨時記号が付いた音が、小節線で打ち消されたあと記号なしで再び現れるなら、
    // 出版譜の慣習では念のための臨時記号を補う。
    for (const staff of score.staves) {
      const lastExplicit = new Map<number, { measure: number; alter: number }>();
      const suggested = new Set<string>();
      for (const chord of staff.chords) {
        const measure = chord.measure.serial;
        for (const note of chord.notes) {
          const alter = tpcToAlter(note.tpc);
          if (note.accidentalShown) {
            lastExplicit.set(note.line, { measure, alter });
            continue;
          }
          const prev = lastExplicit.get(note.line);
          if (!prev || prev.measure !== measure - 1 || prev.alter === alter) {
            continue;
          }
          const key = `${note.line}:${measure}`;
          if (suggested.has(key)) {
            continue;
          }
          suggested.add(key);
          report({
            at: chord,
            messageId: "suggest",
            data: {
              note: tpcToName(note.tpc),
              alter: alterName(alter),
              previousAlter: alterName(prev.alter),
            },
            detail: {
              line: note.line,
              previousMeasure: prev.measure,
              previousAlter: prev.alter,
              currentAlter: alter,
            },
          });
        }
      }
    }
  },
});
