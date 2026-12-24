import type { Frame } from "./articulation";

export type IpaSoundGroup = "vowel" | "diphthong" | "consonant";

export type IpaSound = {
  id: string;
  symbol: string;
  group: IpaSoundGroup;
  kind: string;
  steps: readonly string[];
  tip: string;
  examples: readonly [string, string, string];
  /** Moment shown when motion is reduced. */
  keyAt: number;
  frames: readonly Frame[];
  /** When the audio plays, in animation progress. */
  span: readonly [number, number];
};
