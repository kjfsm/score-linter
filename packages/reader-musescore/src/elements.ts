import type { BarLineTypeName, Chord, Tie } from "@score-linter/musescore-plugin-kit";
import type {
  Articulation,
  BarlineKind,
  KnownArticulation,
  NoteData,
} from "@score-linter/score-model";

const SMUFL_DYNAMIC: Record<string, string> = {
  dynamicPPPPP: "ppppp",
  dynamicPPPP: "pppp",
  dynamicPPP: "ppp",
  dynamicPP: "pp",
  dynamicPiano: "p",
  dynamicMezzo: "m",
  dynamicForte: "f",
  dynamicFF: "ff",
  dynamicFFF: "fff",
  dynamicFFFF: "ffff",
  dynamicFFFFF: "fffff",
  dynamicSforzando: "sf",
  dynamicNiente: "n",
  dynamicRinforzando: "r",
  dynamicZ: "z",
  dynamicFP: "fp",
  dynamicSforzandoPiano: "sfp",
  dynamicSforzandoPianissimo: "sfpp",
  dynamicForteForte: "ff",
  dynamicPianoPiano: "pp",
};

/**
 * 強弱記号のテキストを人が読む文字に直す。MuseScore の Dynamic の plainText は SMuFL の
 * シンボル名が連なった形で届く（「mp」は "dynamicMezzodynamicPiano"）。
 */
// 長い名前から試す（dynamicPP が dynamicPPP の頭に当たらないように）
const SMUFL_NAME_RE = new RegExp(
  Object.keys(SMUFL_DYNAMIC)
    .sort((a, b) => b.length - a.length)
    .join("|"),
  "g",
);

export function dynamicText(raw: string): string {
  return raw.replace(SMUFL_NAME_RE, (name) => SMUFL_DYNAMIC[name] ?? name);
}

export function notesOf(chord: Chord): Array<NoteData> {
  return (chord.notes ?? []).map((note) => ({
    pitch: typeof note.pitch === "number" ? note.pitch : null,
    tpc: note.tpc,
    line: note.line,
    accidentalShown: note.accidental != null,
  }));
}

// subtypeName() は表示言語の名前を返す。ここに無い言語・記号は `other:` として残る。
const ARTICULATION_BY_NAME = new Map<string, KnownArticulation>([
  ["accent", "accent"],
  ["アクセント", "accent"],
  ["marcato", "marcato"],
  ["マルカート", "marcato"],
  ["staccato", "staccato"],
  ["スタッカート", "staccato"],
  ["staccatissimo", "staccatissimo"],
  ["スタッカティッシモ", "staccatissimo"],
  ["tenuto", "tenuto"],
  ["テヌート", "tenuto"],
]);

/** 符尾の向きによる配置の違い（「上スタッカート」「Staccato above」）は、記号としては同じ。 */
export function articulationOf(name: string): Articulation {
  const base = name.replace(/^[上下]/, "").replace(/ (?:above|below)$/i, "");
  return ARTICULATION_BY_NAME.get(base.toLowerCase()) ?? `other:${base}`;
}

/** タイの両端の音高。端の音符が無いか音高を持たなければ null。 */
export function tiePitches(tie: Tie): { startPitch: number | null; endPitch: number | null } {
  const start = tie.startNote?.pitch;
  const end = tie.endNote?.pitch;
  if (typeof start !== "number" || typeof end !== "number") {
    return { startPitch: null, endPitch: null };
  }
  return { startPitch: start, endPitch: end };
}

// Record<BarLineTypeName, …> にしてあるので、上流で足されたメンバの分類漏れは型エラーになる
const BARLINE_KIND: Record<BarLineTypeName, BarlineKind> = {
  END: "final",
  REVERSE_END: "final",
  DOUBLE: "double",
  START_REPEAT: "repeat-start",
  END_REPEAT: "repeat-end",
  END_START_REPEAT: "repeat-both",
  NORMAL: "other",
  BROKEN: "other",
  DOTTED: "other",
  HEAVY: "other",
  DOUBLE_HEAVY: "other",
};

export function barlineKindOf(name: BarLineTypeName | null): BarlineKind {
  return name === null ? "other" : BARLINE_KIND[name];
}
