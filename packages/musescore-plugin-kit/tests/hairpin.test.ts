import { describe, expect, it } from "vite-plus/test";

import type { ScoreElement } from "../src/api/index.ts";
import { isHairpin } from "../src/hairpin.ts";

const fake = (name: string) => ({ name }) as unknown as ScoreElement;

describe("isHairpin", () => {
  it('matches "Hairpin"', () => expect(isHairpin(fake("Hairpin"))).toBe(true));
  it("rejects other names", () => {
    expect(isHairpin(fake("Dynamic"))).toBe(false);
    expect(isHairpin(fake("HairpinSegment"))).toBe(false);
  });
  it("rejects null/undefined", () => {
    expect(isHairpin(null)).toBe(false);
    expect(isHairpin(undefined)).toBe(false);
  });
});
