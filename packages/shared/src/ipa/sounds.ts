import { CONSONANTS } from "./consonants";
import type { IpaSound, IpaSoundGroup } from "./sound";
import { DIPHTHONGS, VOWELS } from "./vowels";

export const IPA_SOUNDS: readonly IpaSound[] = [...VOWELS, ...DIPHTHONGS, ...CONSONANTS];

export const IPA_SOUND_GROUPS: readonly { group: IpaSoundGroup; title: string }[] = [
  { group: "vowel", title: "Nguyên âm đơn" },
  { group: "diphthong", title: "Nguyên âm đôi" },
  { group: "consonant", title: "Phụ âm" },
];
