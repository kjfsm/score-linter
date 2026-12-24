import { formatCsv, formatMarkdown } from "@score-linter/lint-app";
import type { FileResult, ReportedIssue } from "@score-linter/lint-app";
import type { Severity } from "@score-linter/linter";

import type { LintedFile } from "./lint";

export interface Row {
  key: string;
  measureLabel: string;
  severity: Severity;
  partName: string;
  message: string;
  ruleId: string;
}

export function toRows(issues: Array<ReportedIssue>): Array<Row> {
  return issues.map((issue, i) => ({
    // ruleId と位置だけでは、同じ小節の同じ種類の指摘が衝突する
    key: `${issue.ruleId}:${issue.staffIdx}:${issue.tick}:${i}`,
    measureLabel: issue.measureLabel,
    severity: issue.severity,
    partName: issue.partName,
    message: issue.message,
    ruleId: issue.ruleId,
  }));
}

export function summarize(results: Array<Pick<LintedFile, "counts">>): Record<Severity, number> {
  const total: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  for (const { counts } of results) {
    for (const severity of Object.keys(total) as Array<Severity>) {
      total[severity] += counts[severity];
    }
  }
  return total;
}

export type ExportFormat = "markdown" | "csv";

export function exportResults(
  results: Array<Pick<LintedFile, "file" | "issues">>,
  format: ExportFormat,
): { text: string; mimeType: string; extension: string } {
  const files: Array<FileResult> = results.map(({ file, issues }) => ({ file, issues }));
  return format === "csv"
    ? // Excel が UTF-8 と判断できるよう BOM を付ける
      { text: `\uFEFF${formatCsv(files)}`, mimeType: "text/csv", extension: "csv" }
    : { text: formatMarkdown(files), mimeType: "text/markdown", extension: "md" };
}
