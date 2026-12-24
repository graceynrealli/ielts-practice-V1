/** IPA chart (FEAT-018): data and logic shared by the web and the app. Only drawing differs. */
export { poseAt, type Frame, type Pose } from "./articulation";
export { audioSrc, soundAudioId, wordAudioId } from "./audio";
export { MOUTH_LABELS, MOUTH_VIEW_BOX, mouthShapes, type MouthShape } from "./mouth";
export { LEAD_MS, MIN_SOUND_MS, SPEEDS, TAIL_MS, progressAt, totalMs, type Speed } from "./playback";
export type { IpaSound, IpaSoundGroup } from "./sound";
export { IPA_SOUNDS, IPA_SOUND_GROUPS } from "./sounds";
