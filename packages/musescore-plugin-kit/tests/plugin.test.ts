import { describe, expect, it, vi } from "vite-plus/test";

import type { MuseScore } from "../src/api/index.ts";
import { generatedFrom } from "../src/api/index.ts";
import { checkHostVersion, definePlugin, strictEnum } from "../src/plugin.ts";

// generatedFrom.tag（例 "v4.7.3"）から major/minor を取り出す。
const m = /v?(\d+)\.(\d+)/.exec(generatedFrom.tag);
const MAJOR = Number(m?.[1]);
const MINOR = Number(m?.[2]);

function mockHost(major: number, minor: number): MuseScore {
  return {
    mscoreMajorVersion: major,
    mscoreMinorVersion: minor,
    log: vi.fn(),
  } as unknown as MuseScore;
}

describe("definePlugin", () => {
  it("passes the host to run when versions match", () => {
    const host = mockHost(MAJOR, MINOR);
    const run = vi.fn();
    definePlugin({ run })(host);
    expect(run).toHaveBeenCalledWith(host);
  });

  it("calls onVersionMismatch and still runs", () => {
    const host = mockHost(MAJOR, MINOR + 1);
    const run = vi.fn();
    const onVersionMismatch = vi.fn();
    definePlugin({ run, onVersionMismatch })(host);
    expect(onVersionMismatch).toHaveBeenCalledWith(
      expect.objectContaining({ have: { major: MAJOR, minor: MINOR + 1 } }),
      host,
    );
    expect(run).toHaveBeenCalledOnce();
  });

  it("does not run when onVersionMismatch throws", () => {
    const run = vi.fn();
    const onVersionMismatch = () => {
      throw new Error("unsupported");
    };
    expect(() => definePlugin({ run, onVersionMismatch })(mockHost(MAJOR + 1, MINOR))).toThrow(
      "unsupported",
    );
    expect(run).not.toHaveBeenCalled();
  });
});

describe("checkHostVersion", () => {
  it("ok when major/minor match", () => {
    expect(checkHostVersion(mockHost(MAJOR, MINOR)).ok).toBe(true);
  });

  it("returns both versions on mismatch", () => {
    expect(checkHostVersion(mockHost(MAJOR, MINOR + 1))).toEqual({
      ok: false,
      want: { major: MAJOR, minor: MINOR, tag: generatedFrom.tag },
      have: { major: MAJOR, minor: MINOR + 1 },
    });
  });
});

describe("strictEnum", () => {
  it("returns existing members and throws on missing ones", () => {
    const E = strictEnum("Element", { NOTE: 28 });
    expect(E.NOTE).toBe(28);
    // @ts-expect-error 存在しないメンバへのアクセス
    expect(() => E.NOPE).toThrow(/存在しません/);
  });
});
