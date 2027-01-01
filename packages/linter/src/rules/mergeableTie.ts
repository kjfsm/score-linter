import { defineRule } from "../engine.ts";
import { beatCrossing, DURATION_NAMES, metersBySerial, noteValueTicks } from "./support/meter.ts";

const note = { pitch: 60, tpc: 14, line: 0, accidentalShown: false };

export const mergeableTie = defineRule({
  id: "mergeable-tie",
  meta: {
    name: "まとめられるタイ",
    description: "1 つの音符で書けるタイを検出",
    category: "slur-tie",
    severity: "info",
    tier: "nursery",
    docs: "1 つの音符で書けるタイ（まとめても拍をまたがず、後ろの音に記号が無いときだけ）",
  },
  options: {},
  messages: {
    mergeable: ({ first, second, merged }: { first: string; second: string; merged: string }) =>
      `${first}と${second}のタイは 1 つの${merged}で書けます`,
  },
  examples: {
    invalid: [
      {
        score: {
          measures: [{ timeSignature: [4, 4] }],
          chords: [
            { tick: 0, duration: { numerator: 1, denominator: 8 }, notes: [note] },
            { tick: 240, duration: { numerator: 1, denominator: 8 }, notes: [note] },
            { tick: 480, duration: { numerator: 3, denominator: 4 }, notes: [note] },
          ],
          ties: [{ startTick: 0, endTick: 240, startPitch: 60, endPitch: 60 }],
        },
      },
    ],
    valid: [
      {
        score: {
          measures: [{ timeSignature: [4, 4] }],
          chords: [
            { tick: 0, duration: { numerator: 1, denominator: 4 }, notes: [note] },
            { tick: 480, duration: { numerator: 1, denominator: 4 }, notes: [note] },
            { tick: 960, duration: { numerator: 1, denominator: 2 }, notes: [note] },
          ],
          ties: [{ startTick: 480, endTick: 960, startPitch: 60, endPitch: 60 }],
        },
      },
    ],
  },
  run({ score, report }) {
    const meters = metersBySerial(score);
    for (const staff of score.staves) {
      // 後ろの音に注記やヘアピンの端があれば、タイで分けている理由があるとみなす
      const markedTicks = new Set(staff.marks.map((m) => m.tick));
      for (const { start, end } of staff.hairpins) {
        markedTicks.add(start.tick).add(end.tick);
      }
      for (const first of staff.chords) {
        const second = first.next;
        const meter = meters[first.measure.serial];
        if (!second || second.measure !== first.measure || !meter) {
          continue;
        }
        const tied =
          first.notes.length > 0 &&
          first.notes.length === second.notes.length &&
          first.notes.every((n) => n.tieForward?.end.chord === second);
        if (!tied || markedTicks.has(second.tick) || second.articulations.length > 0) {
          continue;
        }
        const firstTicks = noteValueTicks(first.duration, first.tuplet);
        const secondTicks = noteValueTicks(second.duration, second.tuplet);
        if (firstTicks === null || secondTicks === null) {
          continue;
        }
        if (first.tick + firstTicks !== second.tick) {
          continue;
        }
        const mergedTicks = firstTicks + secondTicks;
        const mergedName = DURATION_NAMES[mergedTicks];
        const onset = first.tick - meter.startTick;
        if (!mergedName || beatCrossing(onset, mergedTicks, meter)) {
          continue;
        }
        report({
          at: first,
          messageId: "mergeable",
          data: {
            first: String(DURATION_NAMES[firstTicks]),
            second: String(DURATION_NAMES[secondTicks]),
            merged: mergedName,
          },
          detail: { firstTicks, secondTicks, mergedTicks, timeSig: meter.timeSig },
        });
      }
    }
  },
});
