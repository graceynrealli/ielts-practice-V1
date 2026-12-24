import { tonguePath, type Pose } from "./articulation";

/**
 * The mouth diagram as plain path data, so the web (SVG) and the app (react-native-svg) draw the same picture.
 * Each client only chooses colours by `role`.
 */
export const MOUTH_VIEW_BOX = "0 0 400 300";

export type MouthShape = {
  id: string;
  role: "line" | "tongue" | "tooth" | "voice" | "air";
  d: string;
  opacity: number;
};

export const MOUTH_LABELS = [
  { x: 150, y: 88, text: "Vòm miệng" },
  { x: 246, y: 84, text: "Ngạc mềm" },
  { x: 200, y: 290, text: "Lưỡi" },
  { x: 330, y: 256, text: "Dây thanh" },
  { x: 8, y: 196, text: "Luồng hơi" },
] as const;

const UPPER_LIP_Y = 142;
const LIP_TRAVEL = 36;
const JAW_TRAVEL = 30;
const PROTRUDE = 12;
/** How far the lower lip moves back when it meets the upper teeth. */
const TUCK_BACK = 24;

export const mouthShapes = (pose: Pose): MouthShape[] => {
  const jaw = pose.jaw * JAW_TRAVEL;
  const lipX = -pose.rounding * PROTRUDE;
  const lowerLip = UPPER_LIP_Y + pose.lipGap * LIP_TRAVEL;
  const lowerX = lipX + pose.lipTuck * TUCK_BACK;
  const velumTip = 118 + pose.velum * 34;
  const shape = (id: string, role: MouthShape["role"], d: string, opacity = 1): MouthShape => ({ id, role, d, opacity });
  const mouthAir = [-12, 4, 20].map((dy, i) =>
    shape(`air-mouth-${i}`, "air", `M${62 - pose.air * 14} ${156 + dy} h-${14 + pose.air * 18 + i * 3}`, pose.air * (1 - pose.velum)),
  );
  const noseAir = [0, 14].map((dx, i) => shape(`air-nose-${i}`, "air", `M${50 - dx} ${104 + dx / 2} l-18 6`, pose.air * pose.velum));
  return [
    shape("nose-upper-lip", "line", `M96 30 L58 98 Q52 112 80 112 Q68 118 ${68 + lipX} ${UPPER_LIP_Y - 14} Q${58 + lipX} ${UPPER_LIP_Y} ${82 + lipX} ${UPPER_LIP_Y} L98 ${UPPER_LIP_Y - 8}`),
    shape("palate", "line", "M98 130 Q112 120 128 122 Q150 96 232 98"),
    shape("velum", "line", `M232 98 Q275 100 ${318 - pose.velum * 20} ${velumTip}`),
    shape("throat", "line", "M318 80 L320 286"),
    shape("tongue", "tongue", tonguePath(pose.tongue, pose.jaw)),
    shape("upper-tooth", "tooth", "M99 126 L113 126 L111 155 Q105 159 101 155 Z"),
    shape("lower-tooth", "tooth", `M101 ${162 + jaw} Q106 ${158 + jaw} 111 ${162 + jaw} L113 ${190 + jaw} L99 ${190 + jaw} Z`),
    shape("chin-lower-lip", "line", `M${98 + pose.lipTuck * 8} ${lowerLip + 14} L${84 + lowerX} ${lowerLip} Q${56 + lowerX} ${lowerLip + 4} ${76 + lowerX} ${lowerLip + 22} Q70 ${210 + jaw} 84 ${236 + jaw} Q100 ${262 + jaw} 170 ${268 + jaw}`),
    shape("vocal-folds", "voice", "M304 258 l6 -9 l6 9 l6 -9", pose.voiced ? 1 : 0.35),
    ...mouthAir,
    ...noseAir,
  ];
};
