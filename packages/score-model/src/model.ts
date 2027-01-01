import type { Articulation } from "./articulation.ts";
import type { BarlineKind, Fraction, Measure, PartGroup, RepeatMark, Technique } from "./data.ts";

// ルールが見る楽譜の形。ScoreData に相互参照を張ったもので、`chord.measure`・`note.chord` の
// ように番号や tick を介さず隣の要素へたどれる。作るのは link.ts だけ。
// 循環があるので JSON にはできない。保存や受け渡しには ScoreData を使う。

/** 楽譜の中の位置。注記・音符・スパナーの端はどれもこの形なので、指摘の位置としてそのまま渡せる。 */
export interface Place {
  readonly tick: number;
  readonly measure: Measure;
  /** 楽譜全体に対する位置なら null。 */
  readonly staff: Staff | null;
}

export interface StaffPlace extends Place {
  readonly staff: Staff;
}

export interface Part {
  readonly id: string;
  readonly name: string;
  readonly staves: ReadonlyArray<Staff>;
}

export interface Note {
  /** MIDI 音高。無音程の打楽器などは null。 */
  readonly pitch: number | null;
  /** 綴り（tonal pitch class）。C = 14。 */
  readonly tpc: number;
  /** 譜表上の位置。音部記号に応じた音名とオクターブを表す。 */
  readonly line: number;
  readonly accidentalShown: boolean;
  readonly chord: Chord;
  /** この音から次の音へ掛かるタイ。 */
  readonly tieForward: Tie | null;
  /** 前の音からこの音へ掛かるタイ。 */
  readonly tieBack: Tie | null;
}

interface VoiceEventBase extends StaffPlace {
  /** 声部番号。{@link Staff.voices} の添字。 */
  readonly voice: number;
  readonly duration: Fraction | null;
  readonly tuplet: boolean;
  readonly fermata: boolean;
}

export interface Chord extends VoiceEventBase {
  readonly type: "chord";
  readonly notes: ReadonlyArray<Note>;
  /** 名前順・重複なし。 */
  readonly articulations: ReadonlyArray<Articulation>;
  /** 同じ声部で次に来る和音。間の休符は飛ばす。 */
  readonly next: Chord | null;
  /** この和音から次の和音へ掛かるスラー。スラーの最後の和音には入らない。 */
  readonly slurs: ReadonlyArray<Slur>;
}

export interface Rest extends VoiceEventBase {
  readonly type: "rest";
}

export type VoiceEvent = Chord | Rest;

export interface Voice {
  /** tick 昇順。 */
  readonly events: ReadonlyArray<VoiceEvent>;
  /** その小節の音符と休符。tick 昇順。 */
  eventsIn(measure: Measure): ReadonlyArray<VoiceEvent>;
}

export interface Barline extends StaffPlace {
  readonly kind: BarlineKind;
}

/** 譜表に書かれた調号。移調楽器では記譜の調で、`Note.tpc` と同じ側の綴りになる。 */
export interface KeySignature extends StaffPlace {
  /** シャープの数が正、フラットの数が負。 */
  readonly fifths: number;
}

/** スラーとタイの端。`chord` はその位置で始まる同じ声部の和音。休符の上などでは null。 */
export interface Anchor extends StaffPlace {
  readonly chord: Chord | null;
}

export interface Slur {
  readonly voice: number;
  readonly start: Anchor;
  readonly end: Anchor;
}

export interface Tie {
  readonly voice: number;
  readonly start: Anchor;
  readonly end: Anchor;
  readonly startPitch: number | null;
  readonly endPitch: number | null;
}

export interface Hairpin {
  readonly start: StaffPlace;
  readonly end: StaffPlace;
}

interface MarkBase extends Place {
  /** 楽譜に書かれたままのテキスト。 */
  readonly text: string;
  /** テキストが奏法の指示なら、その奏法。 */
  readonly technique: Technique | null;
}

/** 自由テキスト（奏法・表情・反復の指示など）。 */
export interface TextMark extends MarkBase {
  readonly kind: "text";
  /** `f` や `mp` のように、強弱記号として読めるか。 */
  readonly looksDynamic: boolean;
}

export interface Tempo extends MarkBase {
  readonly kind: "tempo";
  readonly bpm: number | null;
  /** テキストの頭の速度語（allegro など）。 */
  readonly word: string | null;
}

export interface Dynamic extends MarkBase {
  readonly kind: "dynamic";
  /** 修飾語を除いた記号（`f`・`mp` …）。「f espr.」は mark `f`・modifier `espr.`。 */
  readonly mark: string | null;
  readonly modifier: string;
  /** cresc. や dim. なら、その向き。 */
  readonly change: "crescendo" | "diminuendo" | null;
}

export interface Rehearsal extends MarkBase {
  readonly kind: "rehearsal";
  readonly label: string;
}

/** 楽譜に書かれた注記。種類は楽譜の記法の区別で、ソースの要素の種類ではない。 */
export type Mark = TextMark | Tempo | Dynamic | Rehearsal;

/** テンポの変化の指示。テンポ表記として書かれたものも、自由テキストのものも入る。 */
export interface TempoChange extends Place {
  readonly text: string;
  /** `gradual` は rit. や accel. のような漸次的な変化、`reset` は a tempo のような解除。 */
  readonly change: "gradual" | "reset";
}

/** 反復の記号か指示。「D.S. al Coda」のように 1 つの注記が複数になることがある。 */
export interface Repeat extends Place {
  readonly text: string;
  readonly mark: RepeatMark;
}

/** 配列はどれも、断りが無ければ tick 昇順。 */
export interface Staff {
  readonly index: number;
  readonly part: Part;
  /** 添字が声部番号。音符も休符も無い声部は空の events を持つ。 */
  readonly voices: ReadonlyArray<Voice>;
  /** 全声部の和音。同じ tick なら声部の順。 */
  readonly chords: ReadonlyArray<Chord>;
  /** この譜表に書かれた注記。楽譜全体に付いたものは含まない。 */
  readonly marks: ReadonlyArray<Mark>;
  /** {@link marks} のうちの強弱記号。 */
  readonly dynamics: ReadonlyArray<Dynamic>;
  /** この譜表に効く強弱記号。{@link dynamics} に楽譜全体に付いたものを加える。 */
  readonly dynamicsInEffect: ReadonlyArray<Dynamic>;
  readonly slurs: ReadonlyArray<Slur>;
  readonly ties: ReadonlyArray<Tie>;
  readonly hairpins: ReadonlyArray<Hairpin>;
  readonly barlines: ReadonlyArray<Barline>;
  /** 書かれている調号。システムの頭で繰り返し表示される分は含まない。 */
  readonly keySignatures: ReadonlyArray<KeySignature>;
}

/** 配列はどれも、断りが無ければ tick 昇順。 */
export interface Score {
  readonly parts: ReadonlyArray<Part>;
  /** 添字が {@link Staff.index}。 */
  readonly staves: ReadonlyArray<Staff>;
  /** 添字 + 1 が {@link Measure.serial}。 */
  readonly measures: ReadonlyArray<Measure>;
  readonly partGroups: ReadonlyArray<PartGroup>;
  readonly texts: ReadonlyArray<TextMark>;
  readonly tempos: ReadonlyArray<Tempo>;
  readonly tempoChanges: ReadonlyArray<TempoChange>;
  readonly rehearsals: ReadonlyArray<Rehearsal>;
  readonly repeats: ReadonlyArray<Repeat>;
}
