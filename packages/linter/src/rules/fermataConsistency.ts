import type { Measure, Staff, VoiceEvent } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";

export const fermataConsistency = defineRule({
  id: "fermata-consistency",
  meta: {
    name: "フェルマータの食い違い",
    description: "他のパートにあるフェルマータが無い譜表を検出",
    category: "notation",
    severity: "warning",
    tier: "nursery",
    docs: "他のパートでフェルマータのある小節に、フェルマータが無いパート",
  },
  options: {},
  messages: {
    missing: "他のパートにあるフェルマータがこのパートにありません",
  },
  examples: {
    invalid: [
      {
        score: {
          parts: [{}, {}],
          chords: [
            { staff: 0, tick: 480, fermata: true },
            { staff: 1, tick: 480 },
          ],
        },
      },
    ],
    valid: [
      {
        score: {
          parts: [{}, {}],
          chords: [
            { staff: 0, tick: 480, fermata: true },
            { staff: 1, tick: 480, fermata: true },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    const withFermata = new Map<Measure, { staves: Set<Staff>; first: VoiceEvent }>();
    for (const staff of score.staves) {
      for (const voice of staff.voices) {
        for (const event of voice.events) {
          if (!event.fermata) {
            continue;
          }
          const entry = withFermata.get(event.measure);
          if (!entry) {
            withFermata.set(event.measure, { staves: new Set([staff]), first: event });
            continue;
          }
          entry.staves.add(staff);
          if (event.tick < entry.first.tick) {
            entry.first = event;
          }
        }
      }
    }
    // 位置は比べない。全休符の上のフェルマータは小節の頭に付き、旋律の音符のフェルマータと位置がずれる。
    // 譜表ではなくパートで比べる。ピアノは片手の譜表にだけフェルマータを書くことがある
    for (const [measure, { staves, first }] of withFermata) {
      for (const part of score.parts) {
        if (part.staves.some((s) => staves.has(s))) {
          continue;
        }
        const played = part.staves.find((s) =>
          s.voices.some((v) => v.eventsIn(measure).length > 0),
        );
        if (!played) {
          continue;
        }
        report({
          at: { tick: first.tick, measure, staff: played },
          messageId: "missing",
          detail: { stavesWithFermata: [...staves].map((s) => s.index).sort((a, b) => a - b) },
        });
      }
    }
  },
});
