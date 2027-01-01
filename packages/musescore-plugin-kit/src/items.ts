import type { EngravingItem, ScoreElement } from "./api/index.ts";

/**
 * どの要素にもある項目だけを持つ形。生成された `EngravingItem` は全要素の項目を 1 つに持つので、
 * セグメントから取り出した要素はこの型で受け、`isTempo` などで絞ってから固有の項目を読む。
 * `EngravingItem` のまま述語に渡すと、絞っても全部の項目が見える。
 */
export type ScoreItem = ScoreElement &
  Pick<
    EngravingItem,
    "parent" | "staff" | "staffIdx" | "track" | "visible" | "generated" | "selected" | "subtypeName"
  >;

// `name` をリテラルにするのは、項目が同じ要素どうしを型の上で別のものにするため。
// 同じ型だと、述語が偽の枝で `never` に狭まる。
type Item<Name extends string, Key extends keyof EngravingItem> = ScoreItem &
  Pick<EngravingItem, Key> & { readonly name: Name };

export type DynamicItem = Item<"Dynamic", "text" | "dynamicType" | "velocity">;
export type ExpressionItem = Item<"Expression", "text">;
export type TempoItem = Item<"Tempo" | "TempoText", "text" | "tempo" | "tempoFollowText">;
export type StaffTextItem = Item<"StaffText", "text">;
export type SystemTextItem = Item<"SystemText", "text">;
export type RehearsalMarkItem = Item<"RehearsalMark", "text">;
export type PlayTechAnnotationItem = Item<"PlayTechAnnotation", "text" | "playTechType">;
export type BarLineItem = Item<"BarLine", "barlineType">;
export type KeySigItem = Item<"KeySig", "actualKey" | "concertKey">;
export type TimeSigItem = Item<"TimeSig", "timesig" | "timesigType">;
export type ClefItem = Item<"Clef", "concertClefType" | "transposingClefType">;
export type FermataItem = Item<"Fermata", "subtype" | "timeStretch" | "symbol">;
