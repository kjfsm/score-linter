import { describe, expect, it } from "vite-plus/test";

import type { EngravingItem, Score, Selection } from "../src/api/index.ts";
import {
  getSelectedElements,
  getSelectionRange,
  selectElements,
  selectRange,
} from "../src/selection.ts";

function scoreWith(selection: Selection | null): Score {
  return { selection } as unknown as Score;
}

const el = (name: string) => ({ name }) as unknown as EngravingItem;

describe("getSelectedElements", () => {
  it("returns an empty array when selection is null", () => {
    expect(getSelectedElements(scoreWith(null))).toEqual([]);
  });

  it("returns the selection's elements", () => {
    const elements = [el("Note"), el("Chord")];
    const sel = { isRange: false, elements } as unknown as Selection;
    expect(getSelectedElements(scoreWith(sel))).toBe(elements);
  });
});

describe("getSelectionRange", () => {
  it("returns null without a range selection", () => {
    expect(getSelectionRange(scoreWith(null))).toBeNull();
    const elementSel = { isRange: false, elements: [] } as unknown as Selection;
    expect(getSelectionRange(scoreWith(elementSel))).toBeNull();
  });

  it("derives ticks and tracks from a range selection", () => {
    const sel = {
      isRange: true,
      elements: [],
      startSegment: { tick: 480 },
      endSegment: { tick: 1920 },
      startStaff: 1,
      endStaff: 3,
    } as unknown as Selection;
    expect(getSelectionRange(scoreWith(sel))).toEqual({
      startTick: 480,
      endTick: 1920,
      startTrack: 4,
      endTrack: 12,
    });
  });

  it("uses MAX_SAFE_INTEGER when endSegment is null", () => {
    const sel = {
      isRange: true,
      elements: [],
      startSegment: { tick: 0 },
      endSegment: null,
      startStaff: 0,
      endStaff: 1,
    } as unknown as Selection;
    expect(getSelectionRange(scoreWith(sel))?.endTick).toBe(Number.MAX_SAFE_INTEGER);
  });
});

function recorder() {
  const calls: Array<Array<unknown>> = [];
  const log =
    (name: string) =>
    (...args: Array<unknown>) => {
      calls.push([name, ...args]);
      return true;
    };
  const score = {
    startCmd: log("startCmd"),
    endCmd: log("endCmd"),
    selection: { clear: log("clear"), select: log("select"), selectRange: log("selectRange") },
  } as unknown as Score;
  return { score, calls };
}

describe("selectElements", () => {
  it("selects the first note instead of a chord, inside a command", () => {
    const note = el("Note");
    const chord = { name: "Chord", notes: [note] } as unknown as EngravingItem;
    const dynamic = el("Dynamic");
    const { score, calls } = recorder();
    selectElements(score, [chord, dynamic]);
    expect(calls).toEqual([
      ["startCmd", "select"],
      ["clear"],
      ["select", note, false],
      ["select", dynamic, true],
      ["endCmd", false],
    ]);
  });
});

describe("selectRange", () => {
  it("selects the range inside a command", () => {
    const { score, calls } = recorder();
    selectRange(score, { startTick: 0, endTick: 480, startStaff: 1, endStaff: 2 });
    expect(calls).toEqual([
      ["startCmd", "select range"],
      ["selectRange", 0, 480, 1, 2],
      ["endCmd", false],
    ]);
  });
});
