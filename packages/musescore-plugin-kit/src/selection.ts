import type { Chord, EngravingItem, Score } from "./api/index.ts";
import { withCmd } from "./cmd.ts";
import { isChord } from "./predicates.ts";
import { VOICES_PER_STAFF } from "./tracks.ts";

export interface SelectionRange {
  startTick: number;
  endTick: number;
  startTrack: number;
  endTrack: number;
}

export function getSelectedElements(score: Score): Array<EngravingItem> {
  return score.selection?.elements ?? [];
}

/**
 * Returns the bounding box of the current range selection as plain numbers,
 * or `null` when there is no range selection.
 *
 * `endTick` is `Number.MAX_SAFE_INTEGER` when the selection extends to the end
 * of the score (i.e. `endSegment` is null). `startTrack` / `endTrack` are
 * derived as `staffIdx * 4` to match MuseScore's convention of 4 voices per staff.
 */
export function getSelectionRange(score: Score): SelectionRange | null {
  const sel = score.selection;
  if (!sel || !sel.isRange) {
    return null;
  }
  const startTick = sel.startSegment?.tick ?? 0;
  const endTick = sel.endSegment?.tick ?? Number.MAX_SAFE_INTEGER;
  return {
    startTick,
    endTick,
    startTrack: sel.startStaff * VOICES_PER_STAFF,
    endTrack: sel.endStaff * VOICES_PER_STAFF,
  };
}

/**
 * `elements` だけを選んだ状態にする。和音はそのままでは選べないので、先頭の音符を選ぶ。
 * 選択の変更は `startCmd` / `endCmd` で挟む（裸で呼ぶと数回後に MuseScore が落ちる）。
 */
export function selectElements(
  score: Score,
  elements: ReadonlyArray<EngravingItem | Chord>,
  actionName = "select",
): void {
  withCmd(score, actionName, () => {
    const selection = score.selection;
    if (!selection) {
      return;
    }
    selection.clear();
    let add = false;
    for (const element of elements) {
      const target = isChord(element) ? element.notes[0] : element;
      if (target) {
        selection.select(target, add);
        add = true;
      }
    }
  });
}

/** 範囲選択する。`endTick` と `endStaff` は含まない。 */
export function selectRange(
  score: Score,
  range: { startTick: number; endTick: number; startStaff: number; endStaff: number },
  actionName = "select range",
): void {
  withCmd(score, actionName, () => {
    score.selection?.selectRange(range.startTick, range.endTick, range.startStaff, range.endStaff);
  });
}
