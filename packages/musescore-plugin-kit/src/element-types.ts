import type {
  BarLineType,
  ClefType,
  ElementTypeName,
  EngravingItem,
  Key,
  Measure,
  ScoreElement,
  Segment,
} from "./api/index.ts";
import type {
  DynamicItem,
  ExpressionItem,
  TempoItem,
  StaffTextItem,
  SystemTextItem,
  RehearsalMarkItem,
  PlayTechAnnotationItem,
  BarLineItem,
  KeySigItem,
  TimeSigItem,
  ClefItem,
  FermataItem,
} from "./items.ts";
import { VOICES_PER_STAFF } from "./tracks.ts";

/** Returns the written time signature for the measure, e.g. "4/4". Empty string if unavailable. */
export function getMeasureTimeSig(measure: Measure): string {
  const frac = measure.timesigNominal ?? measure.timesigActual;
  return frac?.str ?? "";
}

/** Iterates measure segments to find the last BarLine element's barlineType. Returns null if none found. */
export function getMeasureEndBarlineType(measure: Measure): BarLineType | null {
  let result: BarLineType | null = null;
  for (const seg of measure.segments) {
    const el = seg.elementAt(0);
    if (el && el.name === "BarLine") {
      result = el.barlineType;
    }
  }
  return result;
}

/**
 * Reads the `actualKey` (concert key, in fifths) from a KeySig element at the given segment
 * for the given staff index. Returns null if no KeySig element is present at that track.
 */
export function getKeySigAt(segment: Segment, staffIdx: number): Key | null {
  for (let voice = 0; voice < VOICES_PER_STAFF; voice++) {
    const el = segment.elementAt(staffIdx * 4 + voice);
    if (el && el.name === "KeySig") {
      return el.actualKey;
    }
  }
  return null;
}

/**
 * Reads the `concertClefType` from a Clef element at the given segment for the given staff index.
 * Returns null if no Clef element is present at that track.
 */
export function getClefTypeAt(segment: Segment, staffIdx: number): ClefType | null {
  for (let voice = 0; voice < VOICES_PER_STAFF; voice++) {
    const el = segment.elementAt(staffIdx * 4 + voice);
    if (el && el.name === "Clef") {
      return el.concertClefType;
    }
  }
  return null;
}

// --- Element-type predicates ---

// Single source of truth: ElementType member name → runtime element name(s).
//
// 実行時の判定は `el.name`（MuseScore が返す要素タイプ名の文字列）で行うため、焼き込んだ
// enum の【値】には依存しない。キーは `ElementTypeName`（生成 enum のメンバ名）で型付けされ、
// `satisfies` によりタイポ・未知のメンバ名がコンパイル時に弾かれる。
const ELEMENT_TYPE_NAMES = {
  DYNAMIC: "Dynamic",
  EXPRESSION: "Expression",
  TEMPO_TEXT: ["Tempo", "TempoText"] as const,
  STAFF_TEXT: "StaffText",
  SYSTEM_TEXT: "SystemText",
  REHEARSAL_MARK: "RehearsalMark",
  PLAYTECH_ANNOTATION: "PlayTechAnnotation",
  BAR_LINE: "BarLine",
  KEYSIG: "KeySig",
  TIMESIG: "TimeSig",
  CLEF: "Clef",
  FERMATA: "Fermata",
} satisfies Partial<Record<ElementTypeName, string | ReadonlyArray<string>>>;

// Generates a type-guard predicate from a name or name list.
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- 述語の型は呼び出し側が指定する
function makeIs<T extends ScoreElement>(names: string | ReadonlyArray<string>) {
  return (el: ScoreElement | null | undefined): el is T =>
    el != null &&
    (Array.isArray(names) ? (names as ReadonlyArray<string>).includes(el.name) : el.name === names);
}

export const isDynamic = makeIs<DynamicItem>(ELEMENT_TYPE_NAMES.DYNAMIC);
export const isExpression = makeIs<ExpressionItem>(ELEMENT_TYPE_NAMES.EXPRESSION);
export const isTempo = makeIs<TempoItem>(ELEMENT_TYPE_NAMES.TEMPO_TEXT);
export const isStaffText = makeIs<StaffTextItem>(ELEMENT_TYPE_NAMES.STAFF_TEXT);
export const isSystemText = makeIs<SystemTextItem>(ELEMENT_TYPE_NAMES.SYSTEM_TEXT);
export const isRehearsalMark = makeIs<RehearsalMarkItem>(ELEMENT_TYPE_NAMES.REHEARSAL_MARK);
export const isPlayTechAnnotation = makeIs<PlayTechAnnotationItem>(
  ELEMENT_TYPE_NAMES.PLAYTECH_ANNOTATION,
);
export const isBarLine = makeIs<BarLineItem>(ELEMENT_TYPE_NAMES.BAR_LINE);
export const isKeySig = makeIs<KeySigItem>(ELEMENT_TYPE_NAMES.KEYSIG);
export const isTimeSig = makeIs<TimeSigItem>(ELEMENT_TYPE_NAMES.TIMESIG);
export const isClef = makeIs<ClefItem>(ELEMENT_TYPE_NAMES.CLEF);
export const isFermata = makeIs<FermataItem>(ELEMENT_TYPE_NAMES.FERMATA);

/** Converts TempoText.tempo (beats per second) to BPM. */
export function getTempoBpm(el: Pick<EngravingItem, "tempo">): number {
  return Math.round(el.tempo * 60);
}
