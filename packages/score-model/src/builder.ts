import type {
  BarlineData,
  ChordData,
  HairpinData,
  KeySignatureData,
  Measure,
  PartGroup,
  RestData,
  ScoreData,
  SlurData,
  StaffData,
  TieData,
} from "./data.ts";
import { interpretAnnotation } from "./interpret.ts";
import type { AnnotationHints } from "./interpret.ts";
import { normalizePartGroups } from "./partGroups.ts";
import { stableSortBy } from "./sort.ts";

const byTick = (a: { tick: number }, b: { tick: number }): number => a.tick - b.tick;

export interface PartInit {
  id: string;
  name: string;
  staffCount: number;
}

/**
 * 要素の位置。絶対 tick が分かるソースは `tick` を、小節の長さが最後まで決まらないソース
 * （MusicXML）は小節の頭からの `offset`（小節末は `"end"`）を渡す。`measure` は通し番号。
 */
export type At = { measure: number } & ({ tick: number } | { offset: number | "end" });

type Placed<T extends { tick: number; measure: number }> = Omit<T, "tick" | "measure"> & { at: At };
type Spanned<T extends { startTick: number; endTick: number }> = Omit<
  T,
  "startTick" | "endTick"
> & { start: At; end: At };

export type ChordInit = Omit<Placed<ChordData>, "type">;
export type RestInit = Omit<Placed<RestData>, "type">;

export interface AnnotationInit {
  at: At;
  /** 楽譜全体に付いた注記は null。 */
  staff: number | null;
  text: string;
  hints?: AnnotationHints;
}

export interface ScoreBuilder {
  /** 小節の順に足す。要素より後でもよいが、{@link finish} までにすべて足す。 */
  addMeasure(measure: Omit<Measure, "serial">): Measure;
  /** 返した和音には、{@link finish} まで音や記号を書き足してよい。 */
  addChord(staff: number, voice: number, chord: ChordInit): ChordData;
  addRest(staff: number, voice: number, rest: RestInit): void;
  addBarline(staff: number, barline: Placed<BarlineData>): void;
  addKeySignature(staff: number, key: Placed<KeySignatureData>): void;
  addAnnotation(annotation: AnnotationInit): void;
  addSlur(slur: Spanned<SlurData>): void;
  addTie(tie: Spanned<TieData>): void;
  addHairpin(hairpin: Spanned<HairpinData>): void;
  addPartGroup(group: PartGroup): void;
  finish(): ScoreData;
}

/**
 * ScoreData を 1 要素ずつ組み立てる。reader は楽譜を走査しながら足していくので、
 * 位置の解決・並べ替え・括弧の正規化は {@link ScoreBuilder.finish} にまとめて置く。
 * 読み込み口が違っても並びの約束がずれないよう、どの reader もここを通す。
 */
export function createScoreBuilder(parts: ReadonlyArray<PartInit>): ScoreBuilder {
  const score: ScoreData = {
    parts: [],
    staves: [],
    measures: [],
    partGroups: [],
    annotations: [],
    slurs: [],
    ties: [],
    hairpins: [],
  };
  for (const init of parts) {
    const first = score.staves.length;
    const staves: Array<number> = [];
    for (let i = 0; i < init.staffCount; i++) {
      staves.push(first + i);
      score.staves.push({
        index: first + i,
        partId: init.id,
        voices: [],
        barlines: [],
        keySignatures: [],
      });
    }
    score.parts.push({ id: init.id, name: init.name, staves });
  }

  const staffAt = (index: number): StaffData => {
    const staff = score.staves[index];
    if (!staff) {
      throw new Error(`譜表 ${index} はありません（譜表は ${score.staves.length} 本）`);
    }
    return staff;
  };
  const voiceOf = (staff: number, voice: number) => {
    const voices = staffAt(staff).voices;
    while (voices.length <= voice) {
      voices.push({ events: [] });
    }
    return voices[voice]!;
  };

  // 小節の頭からの位置で足されたもの。小節が出そろう finish で tick に直す
  const unresolved: Array<() => void> = [];
  const resolve = (at: At, assign: (tick: number) => void): void => {
    if ("tick" in at) {
      assign(at.tick);
      return;
    }
    const { measure: serial, offset } = at;
    unresolved.push(() => {
      const measure = score.measures[serial - 1];
      if (!measure) {
        throw new Error(`小節 ${serial} はありません（小節は ${score.measures.length} 個）`);
      }
      assign(measure.startTick + (offset === "end" ? measure.ticks : offset));
    });
  };
  const placed = <T extends { at: At }>({ at, ...rest }: T) => {
    const item = { ...rest, tick: 0, measure: at.measure };
    resolve(at, (tick) => {
      item.tick = tick;
    });
    return item;
  };
  const spanned = <T extends { start: At; end: At }>({ start, end, ...rest }: T) => {
    const item = { ...rest, startTick: 0, endTick: 0 };
    resolve(start, (tick) => {
      item.startTick = tick;
    });
    resolve(end, (tick) => {
      item.endTick = tick;
    });
    return item;
  };

  return {
    addMeasure(measure) {
      const added = { serial: score.measures.length + 1, ...measure };
      score.measures.push(added);
      return added;
    },
    addChord(staff, voice, init) {
      const chord = placed({ type: "chord" as const, ...init });
      voiceOf(staff, voice).events.push(chord);
      return chord;
    },
    addRest(staff, voice, rest) {
      voiceOf(staff, voice).events.push(placed({ type: "rest" as const, ...rest }));
    },
    addBarline(staff, barline) {
      staffAt(staff).barlines.push(placed(barline));
    },
    addKeySignature(staff, key) {
      staffAt(staff).keySignatures.push(placed(key));
    },
    addAnnotation({ at, staff, text, hints }) {
      if (staff !== null) {
        staffAt(staff);
      }
      score.annotations.push(placed({ at, staff, text, ...interpretAnnotation(text, hints) }));
    },
    addSlur(slur) {
      staffAt(slur.staff);
      score.slurs.push(spanned(slur));
    },
    addTie(tie) {
      staffAt(tie.staff);
      score.ties.push(spanned(tie));
    },
    addHairpin(hairpin) {
      staffAt(hairpin.staff);
      score.hairpins.push(spanned(hairpin));
    },
    addPartGroup: (group) => score.partGroups.push(group),
    finish() {
      for (const assign of unresolved) {
        assign();
      }
      for (const staff of score.staves) {
        for (const voice of staff.voices) {
          voice.events = stableSortBy(voice.events, byTick);
          for (const event of voice.events) {
            if (event.type === "chord" && event.articulations.length > 1) {
              event.articulations = [...new Set(event.articulations)].sort();
            }
          }
        }
        staff.barlines = stableSortBy(staff.barlines, byTick);
        staff.keySignatures = stableSortBy(staff.keySignatures, byTick);
      }
      score.partGroups = normalizePartGroups(score.partGroups);
      return score;
    },
  };
}
