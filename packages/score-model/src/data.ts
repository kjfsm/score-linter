import type { Articulation } from "./articulation.ts";

// reader が作る楽譜の形。JSON.stringify をそのまま通せる純データに保つ。Map・クラス・関数を
// 入れると、プラグインのスナップショットと CLI の --dump-score が壊れる。
// ルールが見るのは、これに相互参照を張った model.ts の形。

export interface Fraction {
  numerator: number;
  denominator: number;
}

export interface TimeSignature {
  numerator: number;
  denominator: number;
}

export interface Measure {
  /** 1 始まりの通し番号。データの中の小節はこの番号で指す。 */
  serial: number;
  /** 楽譜に表示されている小節番号。アウフタクトや番号の付け直しで serial とずれる。 */
  label: string;
  startTick: number;
  ticks: number;
  timeSignature: TimeSignature | null;
}

export interface PartData {
  id: string;
  name: string;
  /** このパートに属する譜表の番号（{@link StaffData.index}）。昇順。 */
  staves: Array<number>;
}

export interface NoteData {
  /** MIDI 音高。無音程の打楽器などは null。 */
  pitch: number | null;
  /** 綴り（tonal pitch class）。C = 14。 */
  tpc: number;
  /** 譜表上の位置。音部記号に応じた音名とオクターブを表す。 */
  line: number;
  accidentalShown: boolean;
}

interface VoiceEventBase {
  tick: number;
  measure: number;
  duration: Fraction | null;
  tuplet: boolean;
  fermata: boolean;
}

export interface ChordData extends VoiceEventBase {
  type: "chord";
  notes: Array<NoteData>;
  /** 名前順・重複なし。 */
  articulations: Array<Articulation>;
}

export interface RestData extends VoiceEventBase {
  type: "rest";
}

export type VoiceEventData = ChordData | RestData;

export interface VoiceData {
  /** tick 昇順。 */
  events: Array<VoiceEventData>;
}

export type BarlineKind =
  | "double"
  | "final"
  | "repeat-start"
  | "repeat-end"
  | "repeat-both"
  | "other";

export interface BarlineData {
  tick: number;
  measure: number;
  kind: BarlineKind;
}

/** 譜表に書かれた調号。移調楽器では記譜の調で、`Note.tpc` と同じ側の綴りになる。 */
export interface KeySignatureData {
  tick: number;
  measure: number;
  /** シャープの数が正、フラットの数が負。 */
  fifths: number;
}

export interface StaffData {
  index: number;
  partId: string;
  /** 添字が声部番号。音符も休符も無い声部は空の events を持つ。 */
  voices: Array<VoiceData>;
  /** tick 昇順。 */
  barlines: Array<BarlineData>;
  /** 書かれている調号。システムの頭で繰り返し表示される分は含まない。tick 昇順。 */
  keySignatures: Array<KeySignatureData>;
}

export interface SlurData {
  staff: number;
  voice: number;
  startTick: number;
  endTick: number;
}

export interface TieData {
  staff: number;
  voice: number;
  startTick: number;
  endTick: number;
  startPitch: number | null;
  endPitch: number | null;
}

export interface HairpinData {
  staff: number;
  startTick: number;
  endTick: number;
}

export type PartGroupSymbol = "bracket" | "square" | "brace" | "line";

/** システムブラケット 1 本。`firstStaff` から `staffCount` 本の連続する譜表を覆う。 */
export interface PartGroup {
  symbol: PartGroupSymbol;
  firstStaff: number;
  staffCount: number;
}

/**
 * 注記の種類。楽譜の記法の区別で、ソースの要素の種類ではない。
 * `text` は自由テキスト（奏法・表情・反復の指示など）。
 */
export type AnnotationKind = "text" | "tempo" | "dynamic" | "rehearsal";

export type Technique =
  | "pizz"
  | "arco"
  | "con-sord"
  | "senza-sord"
  | "solo"
  | "tutti"
  | "div"
  | "unis"
  | "sul-tasto"
  | "sul-pont"
  | "col-legno"
  | "ord"
  | "natural"
  | "mute"
  | "open"
  | "una-corda"
  | "tre-corde"
  | "pres-de-la-table";

export type RepeatMark =
  | "segno"
  | "coda"
  | "fine"
  | "dal-segno"
  | "da-capo"
  | "al-coda"
  | "al-fine"
  | "to-coda";

export type Directive =
  | { type: "technique"; technique: Technique }
  /** `mark` は修飾語を除いた記号（`f`・`mp` …）。「f espr.」は mark `f`・modifier `espr.`。 */
  | { type: "dynamic"; mark: string; modifier: string }
  | { type: "dynamic-change"; direction: "crescendo" | "diminuendo" }
  | { type: "tempo"; bpm: number | null; word: string | null }
  /** `gradual` は rit. や accel. のような漸次的な変化、`reset` は a tempo のような解除。 */
  | { type: "tempo-change"; change: "gradual" | "reset" }
  | { type: "repeat"; mark: RepeatMark }
  | { type: "rehearsal"; label: string };

export interface AnnotationData {
  kind: AnnotationKind;
  tick: number;
  measure: number;
  /** 付いている譜表。楽譜全体に付いた注記は null。 */
  staff: number | null;
  /** 楽譜に書かれたままのテキスト。 */
  text: string;
  directives: Array<Directive>;
}

export interface ScoreData {
  parts: Array<PartData>;
  /** 添字が {@link StaffData.index}。 */
  staves: Array<StaffData>;
  /** 添字 + 1 が {@link Measure.serial}。 */
  measures: Array<Measure>;
  partGroups: Array<PartGroup>;
  /** ソースから読んだ順。 */
  annotations: Array<AnnotationData>;
  slurs: Array<SlurData>;
  ties: Array<TieData>;
  hairpins: Array<HairpinData>;
}
