import type { Measure, Place, Tempo, TempoChange } from "@score-linter/score-model";
import { normalizeText } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";
import type { MessageFormat } from "../types.ts";
import { topTempos } from "./support/tempo.ts";

export const duplicateTempo = defineRule({
  id: "duplicate-tempo",
  meta: {
    name: "重複・矛盾するテンポ表記",
    description: "同じ位置の矛盾するテンポ、変化を挟まないテンポや rit. 等の書き直しを検出",
    category: "tempo",
    severity: "warning",
    tier: "recommended",
    docs: "同じ位置で BPM の違うテンポ表記（warning）、同じ位置の重ね書き、変化を挟まない同じ BPM の言い直しや、解除されないまま重ねて書いた `rit.` 等（info）",
  },
  options: {},
  messages: {
    conflicting: ({ previousBpm, bpm }: { previousBpm: number; bpm: number }) =>
      `同じ位置に BPM の違うテンポ表記があります（${previousBpm} と ${bpm}）`,
    stacked: ({ text }: { text: string }) => `同じ位置にテンポ表記 "${text}" が重ねて付いています`,
    restated: ({ text, previous }: { text: string; previous: Measure }, f: MessageFormat) =>
      `テンポ表記 "${text}" が変化を挟まずに繰り返されています（前回: ${f.measure(previous)}）`,
    repeatedChange: ({ text, previous }: { text: string; previous: Measure }, f: MessageFormat) =>
      `「${text}」が解除されないまま再び書かれています（前回: ${f.measure(previous)}）`,
  },
  examples: {
    invalid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
            { staff: 0, tick: 0, text: "Fast", kind: "tempo", bpm: 140 },
          ],
        },
      },
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
            { staff: 0, measure: 5, tick: 1920, text: "♩ = 120", kind: "tempo", bpm: 120 },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          annotations: [
            { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
            { staff: 0, measure: 3, tick: 960, text: "rit." },
            { staff: 0, measure: 5, tick: 1920, text: "♩ = 120", kind: "tempo", bpm: 120 },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    const gradual = score.tempoChanges.filter((c) => c.change === "gradual");
    const resolves: Array<Place> = [
      ...score.tempoChanges.filter((c) => c.change === "reset"),
      ...score.tempos.filter((t) => t.bpm !== null),
    ];
    const anyBetween = (places: ReadonlyArray<Place>, from: number, to: number) =>
      places.some((p) => p.tick >= from && p.tick < to);

    const top = score.staves[0] ?? null;
    let previous: Tempo | null = null;
    for (const tempo of topTempos(score)) {
      const { bpm, text, word } = tempo;
      const at = { tick: tempo.tick, measure: tempo.measure, staff: top };
      const prev: Tempo | null = previous;
      if (prev && prev.tick === tempo.tick) {
        if (bpm !== null && prev.bpm !== null && bpm !== prev.bpm) {
          report({
            at,
            messageId: "conflicting",
            data: { previousBpm: prev.bpm, bpm },
            detail: { bpms: [prev.bpm, bpm] },
          });
        } else if (bpm === prev.bpm && normalizeText(text) === normalizeText(prev.text)) {
          report({
            at,
            messageId: "stacked",
            data: { text },
            detail: { bpms: [prev.bpm, bpm] },
            severity: "info",
          });
        }
        continue;
      }
      previous = tempo;
      if (!prev || bpm === null || bpm !== prev.bpm) {
        continue;
      }
      // BPM だけの表記は前の速度語を引き継ぐので、語が無ければ同じ表記とみなす
      if (word !== null && word !== prev.word) {
        continue;
      }
      if (anyBetween(gradual, prev.tick, tempo.tick)) {
        continue;
      }
      report({
        at,
        messageId: "restated",
        data: { text, previous: prev.measure },
        detail: { previousMeasure: prev.measure.serial, bpm },
        severity: "info",
      });
    }

    // パートごとに書いた rit. は位置が少しずれることがあるので、注記の付いた先ごとに比べる
    const lastOn = new Map<TempoChange["staff"], TempoChange>();
    for (const change of gradual) {
      const prev = lastOn.get(change.staff);
      lastOn.set(change.staff, change);
      if (!prev || change.tick === prev.tick) {
        continue;
      }
      if (normalizeText(change.text) !== normalizeText(prev.text)) {
        continue;
      }
      // 前の rit. と同じ位置の a tempo はその rit. より前に効くので、解除に数えない
      if (anyBetween(resolves, prev.tick + 1, change.tick + 1)) {
        continue;
      }
      report({
        at: change,
        messageId: "repeatedChange",
        data: { text: change.text.trim(), previous: prev.measure },
        detail: { previousMeasure: prev.measure.serial },
        severity: "info",
      });
    }
  },
});
