import type { Score, Tempo } from "@score-linter/score-model";

/** 最上段の譜表か楽譜全体に付いたテンポ表記。 */
export const topTempos = (score: Score): Array<Tempo> =>
  score.tempos.filter((t) => t.staff === null || t.staff.index === 0);
