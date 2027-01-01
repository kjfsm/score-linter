import type { Mark, Measure, Part, Technique } from "@score-linter/score-model";
import { normalizeText, stableSortBy } from "@score-linter/score-model";

import { defineRule } from "../../engine.ts";
import type { MessageFormat, Rule, RuleExamples, Severity } from "../../types.ts";

interface Repeated {
  label: string;
  previous: Measure;
}

const duplicate = ({ label, previous }: Repeated, f: MessageFormat) =>
  `${label} が既に指示済みの状態で再度指示されています（前回: ${f.measure(previous)}）`;

const MESSAGES = {
  onDuplicate: duplicate,
  offDuplicate: duplicate,
  unclosed: ({ on, off }: { on: string; off: string }) =>
    `${on} のまま曲が終了しています（${off} が必要かもしれません）`,
};

interface TechniquePairConfig {
  id: string;
  name: string;
  description: string;
  docs: string;
  on: ReadonlyArray<Technique>;
  off: ReadonlyArray<Technique>;
  /** 文面に出す表記。on・off が複数の奏法を含んでも、代表の 1 つを書く。 */
  onLabel: string;
  offLabel: string;
  examples: RuleExamples;
  /** on のままさらに on が来たときの severity。省略すると warning。 */
  onDuplicateSeverity?: Severity;
}

/**
 * パートの奏法の指示を時間順に並べる。同じパートの複数の譜表に同じ指示が書かれて
 * いても 1 回と数える。
 */
function techniqueMarksOf(part: Part): Array<Mark> {
  const all: Array<Mark> = [];
  for (const staff of part.staves) {
    all.push(...staff.marks.filter((m) => m.technique !== null));
  }
  const seen = new Set<string>();
  return stableSortBy(all, (a, b) => a.tick - b.tick).filter((m) => {
    const key = `${m.tick}|${normalizeText(m.text)}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function techniquePair(
  config: TechniquePairConfig,
): Rule<Record<never, never>, typeof MESSAGES> {
  return defineRule({
    id: config.id,
    meta: {
      name: config.name,
      description: config.description,
      category: "articulation",
      severity: "warning",
      tier: "recommended",
      docs: config.docs,
    },
    options: {},
    messages: MESSAGES,
    examples: config.examples,
    run({ score, report }) {
      const { onLabel: on, offLabel: off } = config;
      for (const part of score.parts) {
        const staff = part.staves[0];
        if (!staff) {
          continue;
        }
        let isOn = false;
        let hasBeenOn = false;
        let last: Mark | null = null;

        for (const mark of techniqueMarksOf(part)) {
          const technique = mark.technique!;
          const previous: Mark | null = last;
          const at = { tick: mark.tick, measure: mark.measure, staff };
          if (config.on.includes(technique)) {
            if (isOn && previous) {
              report({
                at,
                messageId: "onDuplicate",
                data: { label: on, previous: previous.measure },
                detail: { previousMeasure: previous.measure.serial },
                severity: config.onDuplicateSeverity ?? "warning",
              });
            }
            isOn = true;
            hasBeenOn = true;
            last = mark;
          } else if (config.off.includes(technique)) {
            if (!isOn && hasBeenOn && previous) {
              report({
                at,
                messageId: "offDuplicate",
                data: { label: off, previous: previous.measure },
                detail: { previousMeasure: previous.measure.serial },
              });
            }
            isOn = false;
            last = mark;
          }
        }

        if (isOn && last) {
          report({
            at: { tick: last.tick, measure: last.measure, staff },
            messageId: "unclosed",
            data: { on, off },
          });
        }
      }
    },
  });
}
