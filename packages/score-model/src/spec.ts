import type { Articulation } from "./articulation.ts";
import { createScoreBuilder } from "./builder.ts";
import { TICKS_PER_WHOLE } from "./constants.ts";
import type {
  BarlineKind,
  Fraction,
  HairpinData,
  Measure,
  NoteData,
  PartGroup,
  ScoreData,
  SlurData,
  TieData,
} from "./data.ts";
import type { AnnotationHints } from "./interpret.ts";

export interface PartSpec {
  id?: string;
  name?: string;
  staffCount?: number;
}

export interface MeasureSpec {
  label?: string;
  /** 省略すると拍子どおりの長さ。 */
  ticks?: number;
  /** `[分子, 分母]`。`null` で拍子なし。省略すると 4/4。 */
  timeSignature?: [number, number] | null;
}

interface PlacedSpec {
  tick?: number;
  /** 省略すると tick を含む小節。 */
  measure?: number;
}

export interface VoiceEventSpec extends PlacedSpec {
  staff?: number;
  voice?: number;
  duration?: Fraction | null;
  tuplet?: boolean;
  fermata?: boolean;
}

export interface ChordSpec extends VoiceEventSpec {
  notes?: Array<NoteData>;
  articulations?: Array<Articulation>;
}

export interface AnnotationSpec extends PlacedSpec, AnnotationHints {
  /** 省略すると楽譜全体に付く。 */
  staff?: number;
  text: string;
}

export interface BarlineSpec extends PlacedSpec {
  staff?: number;
  kind: BarlineKind;
}

export interface KeySignatureSpec extends PlacedSpec {
  staff?: number;
  fifths: number;
}

export interface ScoreSpec {
  /** 省略すると 1 譜表のパートが 1 つ。 */
  parts?: Array<PartSpec>;
  /**
   * 省略した小節は、要素の `measure` が指す番号まで補う。補った小節は拍子も長さも持たない。
   * 拍子や小節の長さを見るルールのテストでは宣言する。
   */
  measures?: Array<MeasureSpec>;
  chords?: Array<ChordSpec>;
  rests?: Array<VoiceEventSpec>;
  annotations?: Array<AnnotationSpec>;
  barlines?: Array<BarlineSpec>;
  keySignatures?: Array<KeySignatureSpec>;
  slurs?: Array<
    Partial<Omit<SlurData, "startTick" | "endTick">> & Pick<SlurData, "startTick" | "endTick">
  >;
  ties?: Array<
    Partial<Omit<TieData, "startTick" | "endTick">> & Pick<TieData, "startTick" | "endTick">
  >;
  hairpins?: Array<
    Partial<Omit<HairpinData, "startTick" | "endTick">> & Pick<HairpinData, "startTick" | "endTick">
  >;
  partGroups?: Array<PartGroup>;
}

/** 小さな楽譜を宣言から組み立てる。ルールのテストで、要る要素だけを書くために使う。 */
export function buildScore(spec: ScoreSpec = {}): ScoreData {
  const parts = (spec.parts ?? [{}]).map((p, i) => ({
    id: p.id ?? `P${i + 1}`,
    name: p.name ?? `Part ${i + 1}`,
    staffCount: p.staffCount ?? 1,
  }));
  const builder = createScoreBuilder(parts);

  const measures: Array<Measure> = [];
  let startTick = 0;
  for (const m of spec.measures ?? []) {
    const sig = m.timeSignature === undefined ? ([4, 4] as const) : m.timeSignature;
    const ticks = m.ticks ?? (sig ? (TICKS_PER_WHOLE * sig[0]) / sig[1] : TICKS_PER_WHOLE);
    measures.push(
      builder.addMeasure({
        label: m.label ?? String(measures.length + 1),
        startTick,
        ticks,
        timeSignature: sig ? { numerator: sig[0], denominator: sig[1] } : null,
      }),
    );
    startTick += ticks;
  }

  const referenced = [
    ...(spec.chords ?? []),
    ...(spec.rests ?? []),
    ...(spec.annotations ?? []),
    ...(spec.barlines ?? []),
    ...(spec.keySignatures ?? []),
  ];
  const measureCount = Math.max(1, ...referenced.map((p) => p.measure ?? 1));
  const firstTickIn = (serial: number): number =>
    Math.min(...referenced.filter((p) => p.measure === serial).map((p) => p.tick ?? 0));
  while (measures.length < measureCount) {
    const serial = measures.length + 1;
    const previous = measures[serial - 2]?.startTick;
    if (previous === undefined) {
      startTick = 0;
    } else {
      // 要素が指していない小節は、次に指されている小節までを等分した位置に置く
      let next = serial;
      while (!Number.isFinite(firstTickIn(next))) {
        next++;
      }
      const even = previous + (firstTickIn(next) - previous) / (next - serial + 1);
      startTick = Math.max(startTick, even);
    }
    measures.push(
      builder.addMeasure({ label: String(serial), startTick, ticks: 0, timeSignature: null }),
    );
  }

  const place = (p: PlacedSpec): { tick: number; measure: number } => {
    const tick = p.tick ?? 0;
    if (p.measure !== undefined) {
      return { tick, measure: p.measure };
    }
    let serial = 1;
    for (const m of measures) {
      if (m.startTick <= tick) {
        serial = m.serial;
      }
    }
    return { tick, measure: serial };
  };
  const span = (startTick: number, endTick: number) => ({
    start: place({ tick: startTick }),
    end: place({ tick: endTick }),
  });
  const common = (e: VoiceEventSpec) => ({
    at: place(e),
    duration: e.duration ?? null,
    tuplet: e.tuplet ?? false,
    fermata: e.fermata ?? false,
  });

  for (const c of spec.chords ?? []) {
    builder.addChord(c.staff ?? 0, c.voice ?? 0, {
      ...common(c),
      notes: c.notes ?? [],
      articulations: c.articulations ?? [],
    });
  }
  for (const r of spec.rests ?? []) {
    builder.addRest(r.staff ?? 0, r.voice ?? 0, common(r));
  }
  for (const b of spec.barlines ?? []) {
    builder.addBarline(b.staff ?? 0, { at: place(b), kind: b.kind });
  }
  for (const k of spec.keySignatures ?? []) {
    builder.addKeySignature(k.staff ?? 0, { at: place(k), fifths: k.fifths });
  }
  for (const a of spec.annotations ?? []) {
    const { staff = null, text, tick: _tick, measure: _measure, ...hints } = a;
    builder.addAnnotation({ at: place(a), staff, text, hints });
  }
  for (const s of spec.slurs ?? []) {
    const { startTick, endTick, ...rest } = s;
    builder.addSlur({ staff: 0, voice: 0, ...rest, ...span(startTick, endTick) });
  }
  for (const t of spec.ties ?? []) {
    const { startTick, endTick, ...rest } = t;
    builder.addTie({
      staff: 0,
      voice: 0,
      startPitch: null,
      endPitch: null,
      ...rest,
      ...span(startTick, endTick),
    });
  }
  for (const h of spec.hairpins ?? []) {
    builder.addHairpin({ staff: h.staff ?? 0, ...span(h.startTick, h.endTick) });
  }
  for (const g of spec.partGroups ?? []) {
    builder.addPartGroup(g);
  }

  return builder.finish();
}
