import type { KnownArticulation } from "@score-linter/score-model";

/** `<notations>` の `<articulations>` / `<technical>` / `<ornaments>` の要素名ごとの種類。 */
const ARTICULATIONS: Record<string, KnownArticulation> = {
  // <articulations>
  accent: "accent",
  "strong-accent": "marcato",
  staccato: "staccato",
  tenuto: "tenuto",
  detached: "portato",
  "detached-legato": "portato",
  staccatissimo: "staccatissimo",
  spiccato: "staccatissimo",
  scoop: "scoop",
  plop: "plop",
  doit: "doit",
  falloff: "falloff",
  stress: "stress",
  unstress: "unstress",
  "soft-accent": "soft-accent",
  // <technical>
  "up-bow": "up-bow",
  "down-bow": "down-bow",
  harmonic: "harmonic",
  "open-string": "open",
  open: "open",
  stopped: "stopped",
  "snap-pizzicato": "snap-pizzicato",
  thumb: "thumb-position",
  // <ornaments>
  trill: "trill",
  "trill-mark": "trill",
  turn: "turn",
  "inverted-turn": "inverted-turn",
  mordent: "mordent",
  "inverted-mordent": "inverted-mordent",
  tremolo: "tremolo",
  schleifer: "schleifer",
  "wavy-line": "trill",
};

export function articulationOf(tag: string): KnownArticulation | undefined {
  return ARTICULATIONS[tag];
}
