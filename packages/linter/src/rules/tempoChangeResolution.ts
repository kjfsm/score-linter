import type { Score } from "@score-linter/score-model";

import { defineRule } from "../engine.ts";

/** 音符か休符がある最後の小節の通し番号。どちらも無ければ 0。 */
function lastMusicMeasureOf(score: Score): number {
  let last = 0;
  for (const staff of score.staves) {
    for (const { events } of staff.voices) {
      last = Math.max(last, events[events.length - 1]?.measure.serial ?? 0);
    }
  }
  return last;
}

export const tempoChangeResolution = defineRule({
  id: "tempo-change-resolution",
  meta: {
    name: "テンポ変化の解除漏れ",
    description: "rit./accel.等が解除されないまま終わる箇所を検出",
    category: "tempo",
    severity: "warning",
    tier: "recommended",
    docs: "`rit.`/`accel.` 等が `a tempo`/新テンポで解除されないまま終わる",
  },
  options: {},
  messages: {
    unresolved: ({ label }: { label: string }) =>
      `テンポ変化「${label}」が a tempo 等で解除されていません`,
  },
  examples: {
    invalid: [
      {
        score: {
          chords: [{ tick: 0 }, { staff: 0, tick: 1920, measure: 3 }],
          annotations: [{ staff: 0, measure: 2, tick: 480, text: "rit." }],
        },
      },
    ],
    valid: [
      {
        score: {
          chords: [{ tick: 0 }, { staff: 0, tick: 1920, measure: 3 }],
          annotations: [
            { staff: 0, measure: 2, tick: 480, text: "rit." },
            { staff: 0, measure: 3, tick: 960, text: "a tempo" },
          ],
        },
      },
    ],
  },
  run({ score, report }) {
    // テンポの変化はシステム全体に効くので、パートをまたいで見る
    const resolves = [
      ...score.tempoChanges.filter((c) => c.change === "reset"),
      ...score.tempos.filter((t) => t.bpm !== null),
    ];
    const lastResolve = Math.max(...resolves.map((r) => r.tick));
    // 曲尾の rit. は a tempo を要らないので、最後の音楽小節は見ない
    const lastMusicMeasure = lastMusicMeasureOf(score);
    for (const change of score.tempoChanges) {
      if (change.change !== "gradual" || lastResolve > change.tick) {
        continue;
      }
      if (lastMusicMeasure > 0 && change.measure.serial >= lastMusicMeasure) {
        continue;
      }
      const label = change.text.trim();
      report({ at: change, messageId: "unresolved", data: { label }, detail: { label } });
    }
  },
});
