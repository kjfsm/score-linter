import type { Issue, IssueCategory, Severity } from "@score-linter/linter";
import { compareSeverity } from "@score-linter/linter";
import type { Score } from "@score-linter/score-model";
import { stableSortBy } from "@score-linter/score-model";

/**
 * 表示する指摘 1 件。どのホストもこの形を受け取って並べるだけにする。
 * `measure` は通し番号、`measureLabel` は楽譜に表示されている番号。
 */
export interface ReportedIssue {
  ruleId: string;
  severity: Severity;
  category: IssueCategory;
  message: string;
  partId: string | null;
  /** 楽譜全体に対する指摘では空文字列。 */
  partName: string;
  /** 楽譜全体に対する指摘では -1。 */
  staffIdx: number;
  measure: number;
  /** 小節を持たない指摘（内部エラーなど）では空文字列。 */
  measureLabel: string;
  tick: number;
  detail: Record<string, unknown> | null;
}

/** 小節 → 譜表（楽譜全体の指摘が先）→ 重い順 → tick。同じなら報告された順。 */
function compareIssues(a: ReportedIssue, b: ReportedIssue): number {
  return (
    a.measure - b.measure ||
    a.staffIdx - b.staffIdx ||
    compareSeverity(a.severity, b.severity) ||
    a.tick - b.tick
  );
}

const labelOf = (score: Score, serial: number): string =>
  score.measures[serial - 1]?.label ?? (serial > 0 ? String(serial) : "");

/** linter の指摘に表示の情報を付け、どのホストでも同じ順に並べる。 */
export function presentIssues(score: Score, issues: ReadonlyArray<Issue>): Array<ReportedIssue> {
  const reported = issues.map((issue): ReportedIssue => {
    const staff = issue.at.staff;
    return {
      ruleId: issue.ruleId,
      severity: issue.severity,
      category: issue.category,
      message: issue.message,
      partId: issue.at.partId,
      partName: staff === null ? "" : (score.staves[staff]?.part.name ?? ""),
      staffIdx: staff ?? -1,
      measure: issue.at.measure,
      measureLabel: issue.at.measure > 0 ? labelOf(score, issue.at.measure) : "",
      tick: issue.at.tick,
      detail: issue.detail,
    };
  });
  return stableSortBy(reported, compareIssues);
}

export function countBySeverity(
  issues: ReadonlyArray<{ severity: Severity }>,
): Record<Severity, number> {
  const counts: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  for (const issue of issues) {
    counts[issue.severity]++;
  }
  return counts;
}
