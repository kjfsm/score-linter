import type { MuseScore } from "./api/index.ts";
import { generatedFrom } from "./api/index.ts";

export interface DefinePluginOptions {
  /** プラグイン本体。QML の `MuseScore { }` オブジェクト（ホスト）を受け取る。 */
  run: (host: MuseScore) => void;
  /**
   * 型のターゲット版（`_meta` の `generatedFrom.tag`）と実行版が major/minor で食い違うときに呼ぶ。
   * `run` を止めるなら、ここで throw する。
   */
  onVersionMismatch?: (mismatch: HostVersionMismatch, host: MuseScore) => void;
}

/**
 * プラグインのエントリを定義する。QML からは `Logic.run(mscore)` のように
 * `MuseScore { }` オブジェクト自身を渡す。返り値の関数は、版を照合してから `run` を呼ぶ。
 *
 * @example
 * ```ts
 * export const run = definePlugin({
 *   onVersionMismatch: ({ have }, host) => host.log(`unsupported: ${have.major}.${have.minor}`),
 *   run(host) {
 *     const score = host.curScore;
 *     if (!score) return;
 *     for (const note of iterateNotes(score)) {
 *       if (note.type === host.Element.NOTE) { ... }
 *     }
 *   },
 * });
 * ```
 */
export function definePlugin(opts: DefinePluginOptions): (host: MuseScore) => void {
  return (host: MuseScore): void => {
    const check = checkHostVersion(host);
    if (!check.ok) {
      opts.onVersionMismatch?.(check, host);
    }
    opts.run(host);
  };
}

interface ParsedVersion {
  major: number;
  minor: number;
}

function parseTag(tag: string): ParsedVersion | null {
  const m = /v?(\d+)\.(\d+)/.exec(tag);
  if (!m) {
    return null;
  }
  const major = Number(m[1]);
  const minor = Number(m[2]);
  if (!Number.isFinite(major) || !Number.isFinite(minor)) {
    return null;
  }
  return { major, minor };
}

export interface HostVersionMismatch {
  ok: false;
  /** 型を生成した MuseScore の版。`tag` は `v4.7.3` の形。 */
  want: ParsedVersion & { tag: string };
  have: ParsedVersion;
}

/** {@link checkHostVersion} の結果。予測される失敗なので throw せず Result で返す。 */
export type HostVersionCheck = { ok: true } | HostVersionMismatch;

/**
 * 型が生成された MuseScore バージョン（`generatedFrom.tag`）と、実行中の MuseScore の
 * major/minor を突き合わせる。一致（または tag を解析できない）なら `{ ok: true }`。
 *
 * 値の並び替え（同一 minor の patch 差）は実行時 enum が吸収するため対象外。ここで検出
 * したいのは「型に存在するメンバ・API が実行版に無い」ような major/minor の不一致。
 */
export function checkHostVersion(host: MuseScore): HostVersionCheck {
  const want = parseTag(generatedFrom.tag);
  const have = { major: host.mscoreMajorVersion, minor: host.mscoreMinorVersion };
  if (!want || (have.major === want.major && have.minor === want.minor)) {
    return { ok: true };
  }
  return { ok: false, want: { ...want, tag: generatedFrom.tag }, have };
}

/**
 * enum オブジェクトを Proxy で包み、存在しないメンバへのアクセスを「静かな undefined」ではなく
 * 例外にする（任意・厳格モード）。実行中の MuseScore に無いメンバを参照した時点で落とせる。
 *
 * 注意: MuseScore 4 の JS エンジン（Qt6 の V4）が ES6 `Proxy` を持つことが前提。
 *
 * @example `const Element = strictEnum("Element", host.Element);`
 */
export function strictEnum<T extends object>(name: string, e: T): T {
  return new Proxy(e, {
    get(target, key) {
      if (typeof key === "string" && !(key in target)) {
        throw new Error(`${name}.${key} は実行中の MuseScore に存在しません`);
      }
      return Reflect.get(target, key);
    },
  });
}
