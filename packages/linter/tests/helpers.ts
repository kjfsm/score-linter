import type { AnnotationSpec, ChordSpec, ScoreData, ScoreSpec } from "@score-linter/score-model";
import { buildScore, linkScore } from "@score-linter/score-model";

import { createLinter } from "../src/engine.ts";
import { builtinRules } from "../src/rules/index.ts";
import type { Issue, Rule } from "../src/types.ts";

/** ルールを 1 つだけ有効にしたリンターで lint する。オプションは生の値で渡す。 */
export function runRule(rule: Rule, score: ScoreData, options?: unknown): Array<Issue> {
  return createLinter([rule]).lint(linkScore(score), {
    enabled: { [rule.id]: true },
    options: { [rule.id]: options },
  }).issues;
}

export function runAll(score: ScoreData, enabled: Record<string, boolean> = {}): Array<Issue> {
  const all = Object.fromEntries(builtinRules.map((r) => [r.id, true]));
  return createLinter(builtinRules).lint(linkScore(score), { enabled: { ...all, ...enabled } })
    .issues;
}

/**
 * どの組み込みルールにも引っかからない最小の楽譜に、要素を足したもの。
 * 冒頭にテンポ表記があり、各パートの 1 音目に強弱記号が付いている。
 */
export function cleanScore(
  extra: Omit<ScoreSpec, "parts"> = {},
  partNames: Array<string> = ["Vn1", "Vn2"],
): ScoreData {
  const parts = partNames.map((name, i) => ({ id: `P${i + 1}`, name }));
  const chords: Array<ChordSpec> = parts.map((_, staff) => ({ staff, tick: 0 }));
  const annotations: Array<AnnotationSpec> = [
    { staff: 0, tick: 0, text: "Allegro", kind: "tempo", bpm: 120 },
    ...parts.map((_, staff) => ({ staff, tick: 0, text: "f", kind: "dynamic" as const })),
  ];
  return buildScore({
    ...extra,
    parts,
    chords: [...chords, ...(extra.chords ?? [])],
    annotations: [...annotations, ...(extra.annotations ?? [])],
  });
}

/** 弦楽五重奏（Vn1/Vn2/Va/Vc/Cb）の {@link cleanScore}。 */
export function quintetScore(extra: Omit<ScoreSpec, "parts"> = {}): ScoreData {
  return cleanScore(extra, ["Vn1", "Vn2", "Va", "Vc", "Cb"]);
}
