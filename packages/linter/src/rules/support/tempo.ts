import type { Score, Tempo } from "@score-linter/score-model";

/**
 * テンポ表記を、同じ tick のものごとにまとめて時間順に並べる。テンポはシステム全体に効くので、
 * どの譜表に付いていても見る。パート譜ごとに同じ表記を書いた楽譜では、1 組に何本も入る。
 */
export function temposByTick(score: Score): Array<Array<Tempo>> {
  const groups: Array<Array<Tempo>> = [];
  for (const tempo of score.tempos) {
    const group = groups[groups.length - 1];
    if (group?.[0]?.tick === tempo.tick) {
      group.push(tempo);
    } else {
      groups.push([tempo]);
    }
  }
  return groups;
}

/** その位置のテンポを表すもの。BPM を持つ表記を優先する。 */
export const mainTempo = (group: ReadonlyArray<Tempo>): Tempo =>
  group.find((t) => t.bpm !== null) ?? group[0]!;
