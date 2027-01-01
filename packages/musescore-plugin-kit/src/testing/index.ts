/**
 * MuseScore を起動せずにテストするためのホストと楽譜の組み立て。使う項目だけを持つ偽物で、
 * Node と QJSEngine の両方で動く。
 */
import type { MuseScore } from "../api/index.ts";

// enum の値は実際の MuseScore のどの版とも違う — 焼き込んだ値ではなく、
// ホストの enum から引いていることを確かめるため。
const NoteType = {
  NORMAL: 100,
  ACCIACCATURA: 1,
  APPOGGIATURA: 2,
  GRACE4: 4,
  GRACE16: 8,
  GRACE32: 16,
  GRACE8_AFTER: 32,
  GRACE16_AFTER: 64,
  GRACE32_AFTER: 128,
  INVALID: 255,
};
const BarLineType = { NORMAL: 200, END: 206 };
const Key = { F: 306, C: 307, G: 308 };

export const testHost = {
  NoteType,
  BarLineType,
  Key,
  BracketType: {},
  PlayingTechniqueType: {},
  mscoreMajorVersion: 4,
  mscoreMinorVersion: 7,
} as unknown as MuseScore;

export const QUARTER = 480;

export type TestElement = Record<string, unknown>;

export interface TestSlot {
  track: number;
  element: TestElement;
}
export interface TestNote {
  pitch: number;
  tpc: number;
  line: number;
  accidental?: boolean;
  articulations?: Array<string>;
  tie?: { endTick: number; startPitch: number; endPitch: number };
  slur?: { ticks: number };
  hairpin?: { ticks: number };
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** MuseScore の Fraction は約分された形で届く。 */
export const fraction = (ticks: number) => {
  const whole = 4 * QUARTER;
  const d = gcd(ticks, whole);
  return { numerator: ticks / d, denominator: whole / d };
};

export const testChord = (ticks: number, note: TestNote, startTick: number): TestElement => ({
  name: "Chord",
  noteType: NoteType.NORMAL,
  duration: fraction(ticks),
  articulations: (note.articulations ?? []).map((name) => ({ subtypeName: () => name })),
  notes: [
    {
      pitch: note.pitch,
      tpc: note.tpc,
      line: note.line,
      accidental: note.accidental ? { name: "Accidental" } : null,
      tieForward: note.tie
        ? {
            name: "Tie",
            startNote: { pitch: note.tie.startPitch },
            endNote: { pitch: note.tie.endPitch },
            spannerTick: { ticks: startTick },
            spannerTicks: { ticks: note.tie.endTick - startTick },
          }
        : null,
      spannerForward: [
        ...(note.slur
          ? [
              {
                name: "Slur",
                spannerTick: { ticks: startTick },
                spannerTicks: { ticks: note.slur.ticks },
              },
            ]
          : []),
        ...(note.hairpin
          ? [
              {
                name: "Hairpin",
                spannerTick: { ticks: startTick },
                spannerTicks: { ticks: note.hairpin.ticks },
              },
            ]
          : []),
      ],
    },
  ],
});

export const testRest = (ticks: number): TestElement => ({
  name: "Rest",
  duration: fraction(ticks),
});

export interface TestSegment {
  tick: number;
  slots: Array<TestSlot>;
  annotations?: Array<TestElement>;
}

export function testMeasure(no: number, specs: Array<TestSegment>) {
  const segments = specs.map((spec) => ({
    tick: spec.tick,
    annotations: spec.annotations ?? [],
    nextInMeasure: null as unknown,
    elementAt: (track: number) => spec.slots.find((s) => s.track === track)?.element ?? null,
  }));
  segments.forEach((seg, i) => {
    seg.nextInMeasure = segments[i + 1] ?? null;
  });
  return {
    no,
    tick: { ticks: no * 4 * QUARTER },
    ticks: { ticks: 4 * QUARTER },
    timesigNominal: { str: "4/4" },
    firstSegment: segments[0],
    lastSegment: segments[segments.length - 1],
    nextMeasure: null as unknown,
  };
}
