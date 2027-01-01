import type { Chord, Place, Score, Staff, StaffPlace, VoiceEvent } from "@score-linter/score-model";

/**
 * 譜表 → 比較グループのキーを返す関数。選ばれた種類の括弧のうち、その譜表を覆う最小のもの
 * （入れ子なら内側）を採る。どの括弧にも入らない譜表は null で、比較から外す。
 * 選ばれた種類の括弧が 1 本も無ければ関数ごと null — 呼び出し側は全パート比較に戻る。
 */
export function bracketGroupKeyOf(
  score: Score,
  symbols: ReadonlyArray<string>,
): ((staff: Staff) => string | null) | null {
  const wanted = new Set(symbols);
  const groups = score.partGroups.filter((g) => wanted.has(g.symbol) && g.staffCount >= 2);
  if (groups.length === 0) {
    return null;
  }

  // 小さい括弧から割り当て、先に入ったもの（＝より内側）を優先する
  const sorted = [...groups].sort(
    (a, b) => a.staffCount - b.staffCount || b.firstStaff - a.firstStaff,
  );
  const keyByStaff = new Map<number, string>();
  for (const g of sorted) {
    const key = `${g.firstStaff}:${g.staffCount}`;
    for (let i = g.firstStaff; i < g.firstStaff + g.staffCount; i++) {
      if (!keyByStaff.has(i)) {
        keyByStaff.set(i, key);
      }
    }
  }
  return (staff) => keyByStaff.get(staff.index) ?? null;
}

interface Span {
  readonly start: StaffPlace;
  readonly end: StaffPlace;
}

/** 指摘の `detail` に載せるスパナーの範囲。 */
export const ticksOfSpan = ({ start, end }: Span) => ({ startTick: start.tick, endTick: end.tick });

/** 譜表に付いた記号を、楽譜全体に対する指摘の位置にする。 */
export const scoreWide = ({ tick, measure }: Place): Place => ({ tick, measure, staff: null });

export interface RestEndpoint {
  at: StaffPlace;
  endpoint: "開始" | "終了";
  span: Span;
}

/** 譜表の音符か休符がある tick。 */
export function ticksOf(staff: Staff, type: VoiceEvent["type"]): Set<number> {
  const ticks = new Set<number>();
  for (const voice of staff.voices) {
    for (const event of voice.events) {
      if (event.type === type) {
        ticks.add(event.tick);
      }
    }
  }
  return ticks;
}

/**
 * 譜表のスパナーの端点のうち、休符だけがあり和音が無い位置にあるもの。
 * スパナーの端点は音符に掛かるのが原則で、休符上の端点は浄書ミスであることが多い。
 */
export function restOnlyEndpoints(staff: Staff, spans: ReadonlyArray<Span>): Array<RestEndpoint> {
  if (spans.length === 0) {
    return [];
  }
  const rests = ticksOf(staff, "rest");
  const chords = ticksOf(staff, "chord");
  const onRestOnly = (at: StaffPlace) => rests.has(at.tick) && !chords.has(at.tick);

  const hits: Array<RestEndpoint> = [];
  for (const span of spans) {
    if (onRestOnly(span.start)) {
      hits.push({ at: span.start, endpoint: "開始", span });
    }
    if (onRestOnly(span.end)) {
      hits.push({ at: span.end, endpoint: "終了", span });
    }
  }
  return hits;
}

/** 和音のすべての音が、前の音からタイで続いているか。 */
export const isTiedFromPrevious = (chord: Chord): boolean =>
  chord.notes.length > 0 && chord.notes.every((n) => n.tieBack !== null);

/** 和音のすべての音が、次の音へタイで続くか。 */
export const isTiedToNext = (chord: Chord): boolean =>
  chord.notes.length > 0 && chord.notes.every((n) => n.tieForward !== null);
