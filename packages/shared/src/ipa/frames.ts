import type { Frame, Point, Pose } from "./articulation";

/** Tongue positions, each from tip to root. */
export const TONGUE = {
  rest: [[118, 182], [140, 172], [175, 162], [215, 162], [255, 176], [290, 214]],
  // vowels
  highFront: [[116, 188], [138, 160], [178, 124], [220, 128], [262, 158], [295, 215]],
  nearHighFront: [[118, 188], [142, 170], [180, 140], [220, 141], [262, 165], [295, 215]],
  midFront: [[118, 192], [142, 180], [180, 158], [220, 156], [260, 174], [292, 215]],
  lowFront: [[116, 200], [142, 196], [178, 184], [220, 180], [260, 186], [290, 216]],
  low: [[118, 206], [144, 202], [180, 194], [220, 186], [258, 182], [288, 212]],
  lowBack: [[128, 206], [152, 204], [188, 198], [228, 184], [268, 172], [296, 206]],
  openCentral: [[122, 198], [148, 190], [184, 176], [224, 170], [262, 180], [290, 214]],
  central: [[120, 188], [146, 176], [182, 158], [222, 154], [260, 172], [292, 214]],
  midBack: [[134, 200], [156, 194], [190, 176], [232, 150], [272, 150], [298, 200]],
  highMidBack: [[134, 196], [156, 188], [192, 166], [234, 136], [272, 134], [298, 196]],
  nearHighBack: [[132, 192], [154, 182], [190, 160], [232, 130], [272, 126], [298, 192]],
  highBack: [[130, 190], [152, 178], [188, 154], [230, 120], [270, 114], [296, 190]],
  // consonants
  alveolar: [[115, 132], [130, 125], [172, 150], [218, 160], [258, 178], [292, 216]],
  nearAlveolar: [[117, 140], [138, 132], [176, 146], [220, 160], [258, 178], [292, 216]],
  postAlveolar: [[126, 146], [146, 122], [182, 114], [222, 136], [260, 170], [292, 214]],
  postAlveolarClosed: [[122, 136], [140, 118], [178, 106], [222, 134], [260, 170], [292, 214]],
  velar: [[122, 192], [142, 182], [178, 160], [224, 120], [268, 106], [298, 184]],
  // the lowered velum comes down to meet the tongue
  velarNasal: [[122, 192], [142, 182], [178, 164], [224, 136], [272, 115], [298, 188]],
  retroflex: [[134, 146], [150, 134], [182, 146], [222, 142], [262, 168], [292, 214]],
  betweenTeeth: [[94, 158], [126, 158], [172, 160], [218, 164], [258, 178], [292, 218]],
} satisfies Record<string, readonly Point[]>;

export const pose = (change: Partial<Pose>): Pose => ({
  jaw: 0.2, lipGap: 0.2, rounding: 0, lipTuck: 0, tongue: TONGUE.rest, velum: 0, voiced: false, air: 0, ...change,
});

const REST = pose({});

/** The part of each shape (in animation progress) during which the sound is heard. */
export const SPAN = {
  hold: [0.25, 0.85],
  stop: [0.5, 0.85],
  glide: [0.2, 0.88],
  affricate: [0.45, 0.82],
} as const satisfies Record<string, readonly [number, number]>;

/** Move into one position, stay there, come back. */
export const hold = (target: Pose): Frame[] => [
  { at: 0, pose: REST },
  { at: 0.25, pose: target },
  { at: 0.85, pose: target },
  { at: 1, pose: REST },
];

/** Close somewhere, then let the air go. */
export const stop = (closed: Pose, released: Pose): Frame[] => [
  { at: 0, pose: REST },
  { at: 0.2, pose: closed },
  { at: 0.5, pose: closed },
  { at: 0.6, pose: released },
  { at: 1, pose: REST },
];

/** Start in one position and slide into another. */
export const glide = (from: Pose, to: Pose): Frame[] => [
  { at: 0, pose: REST },
  { at: 0.2, pose: from },
  { at: 0.45, pose: from },
  { at: 0.75, pose: to },
  { at: 0.88, pose: to },
  { at: 1, pose: REST },
];
