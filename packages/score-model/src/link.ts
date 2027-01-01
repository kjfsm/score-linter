import type {
  AnnotationData,
  ChordData,
  Directive,
  Measure,
  ScoreData,
  VoiceEventData,
} from "./data.ts";
import type {
  Anchor,
  Chord,
  Dynamic,
  Mark,
  Note,
  Part,
  Place,
  Rehearsal,
  Repeat,
  Score,
  Slur,
  Staff,
  StaffPlace,
  Tempo,
  TempoChange,
  TextMark,
  Tie,
  Voice,
  VoiceEvent,
} from "./model.ts";
import { stableSortBy } from "./sort.ts";

type Writable<T> = {
  -readonly [K in keyof T]: T[K] extends ReadonlyArray<infer E> ? Array<E> : T[K];
};

const byTick = (a: Place, b: Place): number => a.tick - b.tick;
const byStart = (a: { start: Place }, b: { start: Place }): number => a.start.tick - b.start.tick;

/** tick 昇順の items のうち、`tick` 以上の最初の添字。無ければ length。 */
function firstIndexFrom(items: ReadonlyArray<{ tick: number }>, tick: number): number {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid]!.tick < tick) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

function groupByMeasure(events: ReadonlyArray<VoiceEvent>): Map<Measure, Array<VoiceEvent>> {
  const groups = new Map<Measure, Array<VoiceEvent>>();
  for (const event of events) {
    const group = groups.get(event.measure);
    if (group) {
      group.push(event);
    } else {
      groups.set(event.measure, [event]);
    }
  }
  return groups;
}

function createVoice(events: ReadonlyArray<VoiceEvent>): Voice {
  let groups: Map<Measure, Array<VoiceEvent>> | null = null;
  return {
    events,
    eventsIn(measure) {
      groups ??= groupByMeasure(events);
      return groups.get(measure) ?? [];
    },
  };
}

function directiveOf<T extends Directive["type"]>(
  annotation: AnnotationData,
  type: T,
): Extract<Directive, { type: T }> | undefined {
  return annotation.directives.find((d): d is Extract<Directive, { type: T }> => d.type === type);
}

function markOf(annotation: AnnotationData, place: Place): Mark {
  const { kind, text } = annotation;
  const base = {
    ...place,
    text,
    technique: directiveOf(annotation, "technique")?.technique ?? null,
  };
  const dynamic = directiveOf(annotation, "dynamic");
  switch (kind) {
    case "text":
      return { kind, ...base, looksDynamic: dynamic !== undefined };
    case "tempo": {
      const tempo = directiveOf(annotation, "tempo");
      return { kind, ...base, bpm: tempo?.bpm ?? null, word: tempo?.word ?? null };
    }
    case "dynamic":
      return {
        kind,
        ...base,
        mark: dynamic?.mark ?? null,
        modifier: dynamic?.modifier ?? "",
        change: directiveOf(annotation, "dynamic-change")?.direction ?? null,
      };
    default:
      return { kind, ...base, label: directiveOf(annotation, "rehearsal")?.label ?? text.trim() };
  }
}

/**
 * タイを、和音のどの音に掛かるかへ割り当てる。音高が合う音を探し、無ければ（音高の違う音を
 * 結んだ書き間違いなど）まだタイの無い最初の音にする。
 */
function noteFor(
  chord: Chord | null,
  pitch: number | null,
  side: "tieForward" | "tieBack",
): Writable<Note> | undefined {
  const free = (chord?.notes ?? []).filter((n) => n[side] === null);
  return free.find((n) => n.pitch === pitch) ?? free[0];
}

function link(data: ScoreData): Score {
  const { measures } = data;
  const measureOf = (serial: number): Measure => {
    const measure = measures[serial - 1];
    if (!measure) {
      throw new Error(`小節 ${serial} はありません（小節は ${measures.length} 個）`);
    }
    return measure;
  };
  const starts = measures.map((m) => ({ tick: m.startTick }));
  // 先頭より前の tick は最初の小節に、末尾より後ろの tick は最後の小節に入れる
  const measureAt = (tick: number): Measure =>
    measureOf(Math.max(1, firstIndexFrom(starts, tick + 1)));

  const parts = data.parts.map((p): Writable<Part> => ({ id: p.id, name: p.name, staves: [] }));
  const partById = new Map(parts.map((p) => [p.id, p]));
  /** 譜表 → 声部 → tick 昇順の和音。 */
  const voiceChords: Array<Array<Array<Writable<Chord>>>> = [];

  const linkChord = (chord: ChordData, staff: Staff, voice: number): Writable<Chord> => {
    const linked: Writable<Chord> = {
      ...chord,
      measure: measureOf(chord.measure),
      staff,
      voice,
      notes: [],
      next: null,
      slurs: [],
    };
    for (const note of chord.notes) {
      linked.notes.push({ ...note, chord: linked, tieForward: null, tieBack: null });
    }
    return linked;
  };
  const linkEvent = (
    event: VoiceEventData,
    staff: Staff,
    voice: number,
    chords: Array<Writable<Chord>>,
  ): VoiceEvent => {
    if (event.type === "rest") {
      return { ...event, measure: measureOf(event.measure), staff, voice };
    }
    const chord = linkChord(event, staff, voice);
    const previous = chords[chords.length - 1];
    if (previous) {
      previous.next = chord;
    }
    chords.push(chord);
    return chord;
  };

  const staves = data.staves.map((s): Writable<Staff> => {
    const part = partById.get(s.partId);
    if (!part) {
      throw new Error(`譜表 ${s.index} のパート ${s.partId} はありません`);
    }
    const staff: Writable<Staff> = {
      index: s.index,
      part,
      voices: [],
      chords: [],
      marks: [],
      dynamics: [],
      dynamicsInEffect: [],
      slurs: [],
      ties: [],
      hairpins: [],
      barlines: [],
      keySignatures: [],
    };
    part.staves.push(staff);
    const byVoice = s.voices.map((v, voice) => {
      const chords: Array<Writable<Chord>> = [];
      staff.voices.push(createVoice(v.events.map((e) => linkEvent(e, staff, voice, chords))));
      return chords;
    });
    voiceChords.push(byVoice);
    staff.chords = stableSortBy(([] as Array<Chord>).concat(...byVoice), byTick);
    staff.barlines = s.barlines.map((b) => ({ ...b, measure: measureOf(b.measure), staff }));
    staff.keySignatures = s.keySignatures.map((k) => ({
      ...k,
      measure: measureOf(k.measure),
      staff,
    }));
    return staff;
  });

  const staffOf = (index: number): Writable<Staff> => {
    const staff = staves[index];
    if (!staff) {
      throw new Error(`譜表 ${index} はありません（譜表は ${staves.length} 本）`);
    }
    return staff;
  };
  const placeOn = (staff: Staff, tick: number): StaffPlace => ({
    tick,
    measure: measureAt(tick),
    staff,
  });
  const anchorOn = (staff: Staff, voice: number, tick: number): Anchor => {
    const chords = voiceChords[staff.index]?.[voice] ?? [];
    const chord = chords[firstIndexFrom(chords, tick)];
    return { ...placeOn(staff, tick), chord: chord?.tick === tick ? chord : null };
  };

  for (const { staff: index, voice, startTick, endTick } of data.slurs) {
    const staff = staffOf(index);
    const slur: Slur = {
      voice,
      start: anchorOn(staff, voice, startTick),
      end: anchorOn(staff, voice, endTick),
    };
    staff.slurs.push(slur);
    const chords = voiceChords[index]?.[voice] ?? [];
    for (let i = firstIndexFrom(chords, startTick); i < chords.length; i++) {
      const chord = chords[i]!;
      if (chord.tick >= endTick) {
        break;
      }
      chord.slurs.push(slur);
    }
  }
  for (const { staff: index, voice, startTick, endTick, startPitch, endPitch } of data.ties) {
    const staff = staffOf(index);
    const tie: Tie = {
      voice,
      start: anchorOn(staff, voice, startTick),
      end: anchorOn(staff, voice, endTick),
      startPitch,
      endPitch,
    };
    staff.ties.push(tie);
    const from = noteFor(tie.start.chord, startPitch, "tieForward");
    const to = noteFor(tie.end.chord, endPitch, "tieBack");
    if (from) {
      from.tieForward = tie;
    }
    if (to) {
      to.tieBack = tie;
    }
  }
  for (const { staff: index, startTick, endTick } of data.hairpins) {
    const staff = staffOf(index);
    staff.hairpins.push({ start: placeOn(staff, startTick), end: placeOn(staff, endTick) });
  }

  const texts: Array<TextMark> = [];
  const tempos: Array<Tempo> = [];
  const tempoChanges: Array<TempoChange> = [];
  const rehearsals: Array<Rehearsal> = [];
  const repeats: Array<Repeat> = [];
  const addDynamic = (dynamic: Dynamic): void => {
    if (dynamic.staff) {
      const staff = staffOf(dynamic.staff.index);
      staff.dynamics.push(dynamic);
      staff.dynamicsInEffect.push(dynamic);
      return;
    }
    for (const staff of staves) {
      staff.dynamicsInEffect.push(dynamic);
    }
  };
  for (const annotation of stableSortBy(data.annotations, (a, b) => a.tick - b.tick)) {
    const { text, tick } = annotation;
    const staff = annotation.staff === null ? null : staffOf(annotation.staff);
    const place: Place = { tick, measure: measureOf(annotation.measure), staff };
    const mark = markOf(annotation, place);
    staff?.marks.push(mark);
    if (mark.kind === "dynamic") {
      addDynamic(mark);
      continue;
    }
    if (mark.kind === "text") {
      texts.push(mark);
    } else if (mark.kind === "tempo") {
      tempos.push(mark);
    } else {
      rehearsals.push(mark);
    }
    for (const d of annotation.directives) {
      // テンポの変化を練習番号に、反復をテンポ表記に書くことは無い
      if (d.type === "tempo-change" && mark.kind !== "rehearsal") {
        tempoChanges.push({ ...place, text, change: d.change });
      } else if (d.type === "repeat" && mark.kind !== "tempo") {
        repeats.push({ ...place, text, mark: d.mark });
      }
    }
  }

  for (const staff of staves) {
    staff.slurs = stableSortBy(staff.slurs, byStart);
    staff.ties = stableSortBy(staff.ties, byStart);
    staff.hairpins = stableSortBy(staff.hairpins, byStart);
  }
  return {
    parts,
    staves,
    measures,
    partGroups: data.partGroups,
    texts,
    tempos,
    tempoChanges,
    rehearsals,
    repeats,
  };
}

const linked = new WeakMap<ScoreData, Score>();

/**
 * 保存用の楽譜に相互参照を張る。結果は `data` ごとに覚えておくので、設定を変えて検査し直しても
 * 1 度しか作らない。`data` は組み立てたあと書き換えない前提で、書き換えると古い結果が返る。
 */
export function linkScore(data: ScoreData): Score {
  let score = linked.get(data);
  if (!score) {
    score = link(data);
    linked.set(data, score);
  }
  return score;
}
