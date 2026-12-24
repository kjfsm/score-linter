import type { Score } from "@score-linter/musescore-api-types";

export function withCmd<T>(score: Score, actionName: string, fn: () => T): T {
  score.startCmd(actionName);
  try {
    const result = fn();
    score.endCmd(false);
    return result;
  } catch (error) {
    score.endCmd(true);
    throw error;
  }
}
