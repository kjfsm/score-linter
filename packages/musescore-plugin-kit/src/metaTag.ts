import type { Score } from "./api/index.ts";

export function getMetaTag(score: Score, tag: string): string | undefined {
  const value = score.metaTag(tag);
  return value === "" ? undefined : value;
}
