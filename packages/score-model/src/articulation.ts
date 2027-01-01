/** 種類を見分けられる奏法記号。どの reader から読んでも同じ名前になる。 */
export type KnownArticulation =
  | "accent"
  | "marcato"
  | "staccato"
  | "staccatissimo"
  | "tenuto"
  | "portato"
  | "stress"
  | "unstress"
  | "soft-accent"
  | "scoop"
  | "plop"
  | "doit"
  | "falloff"
  | "up-bow"
  | "down-bow"
  | "harmonic"
  | "open"
  | "stopped"
  | "snap-pizzicato"
  | "thumb-position"
  | "trill"
  | "turn"
  | "inverted-turn"
  | "mordent"
  | "inverted-mordent"
  | "tremolo"
  | "schleifer";

/** 見分けられない記号は、ソースでの名前を `other:` に続けて残す。同じ楽譜の中では比べられる。 */
export type Articulation = KnownArticulation | `other:${string}`;
