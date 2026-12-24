/** Ids follow `audioIdSchema`; the files are made by scripts/generate-ipa-audio.py. */
export const wordAudioId = (word: string): string => `ipa/${word.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
export const soundAudioId = (soundId: string): string => `ipa/sound-${soundId}`;
export const audioSrc = (id: string): string => `/audio/${id}.mp3`;
