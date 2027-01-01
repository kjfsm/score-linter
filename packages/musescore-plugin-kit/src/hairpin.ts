import type { HairpinType, ScoreElement, Spanner } from "./api/index.ts";

/**
 * A MuseScore hairpin (crescendo/diminuendo). Extends Spanner so that spannerTick and
 * spannerTicks are accessible after narrowing with isHairpin.
 */
export interface Hairpin extends Spanner {
  hairpinType: HairpinType;
}

export function isHairpin(el: ScoreElement | null | undefined): el is Hairpin {
  return el?.name === "Hairpin";
}
