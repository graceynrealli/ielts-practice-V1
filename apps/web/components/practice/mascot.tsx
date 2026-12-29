export type MascotMood = "happy" | "cheer" | "sad" | "worry" | "time";

export const MOOD_LABEL: Record<MascotMood, string> = {
  happy: "vui",
  cheer: "rất vui",
  sad: "buồn",
  worry: "lo lắng",
  time: "sốt ruột",
};

const INK = "#1e2b25";
const MINT = "#22b573";
const MINT_DARK = "#128a54";
const SKY = "#3aa0ff";
const SUN = "#ffc21a";
const CORAL = "#ff5a4e";

const stroke = { stroke: INK, strokeWidth: 2.8, strokeLinejoin: "round" as const };
const arm = { fill: MINT, stroke: INK, strokeWidth: 2.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const Arms = ({ mood }: { mood: MascotMood }) => {
  switch (mood) {
    case "happy":
      return (
        <>
          <path d="M51 104C40 108 37 120 44 124C50 127 55 119 56 112" {...arm} />
          <path d="M109 104C122 98 130 84 124 77C119 72 111 80 108 92" {...arm} />
        </>
      );
    case "cheer":
      return (
        <>
          <path d="M52 103C38 95 32 82 38 75C44 70 51 78 55 91" {...arm} />
          <path d="M108 103C122 95 128 82 122 75C116 70 109 78 105 91" {...arm} />
        </>
      );
    case "sad":
      return (
        <>
          <path d="M51 104C42 110 42 122 49 124C54 125 57 118 56 112" {...arm} />
          <path d="M109 104C118 110 118 122 111 124C106 125 103 118 104 112" {...arm} />
        </>
      );
    case "worry":
      return (
        <>
          <path d="M51 104C40 108 37 120 44 124C50 127 55 119 56 112" {...arm} />
          <path d="M109 104C120 108 123 120 116 124C110 127 105 119 104 112" {...arm} />
        </>
      );
    case "time":
      return (
        <>
          <path d="M51 104C40 108 37 120 44 124C50 127 55 119 56 112" {...arm} />
          <path d="M109 104C120 105 126 98 124 91C121 86 113 89 108 96" {...arm} />
          <g transform="translate(121 74)">
            <path d="M0 0H14M0 20H14" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M2 1H12L8 10L12 19H2L6 10Z" fill="#fff" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M4 18H10L7 13Z" fill={SUN} />
          </g>
        </>
      );
  }
};

const Face = ({ mood }: { mood: MascotMood }) => {
  const cheeks = (
    <>
      <ellipse cx="52" cy="82" rx="5" ry="3" fill={CORAL} opacity={mood === "sad" || mood === "worry" ? 0.7 : 1} />
      <ellipse cx="108" cy="82" rx="5" ry="3" fill={CORAL} opacity={mood === "sad" || mood === "worry" ? 0.7 : 1} />
    </>
  );
  switch (mood) {
    case "cheer":
      return (
        <>
          <path d="M57 76Q62 70 67 76M93 76Q98 70 103 76" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {cheeks}
          <path d="M72 80Q80 90 88 80Z" fill={CORAL} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        </>
      );
    case "worry":
      return (
        <>
          <circle cx="62" cy="75" r="6.2" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="98" cy="75" r="6.2" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="62" cy="75" r="2.8" fill={INK} />
          <circle cx="98" cy="75" r="2.8" fill={INK} />
          {cheeks}
          <path d="M74 84Q77 82 80 84Q83 86 86 84" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    default: {
      const ry = mood === "sad" ? 4.8 : 5.2;
      return (
        <>
          <ellipse cx="62" cy={mood === "sad" ? 76 : 75} rx="4.2" ry={ry} fill={INK} />
          <ellipse cx="98" cy={mood === "sad" ? 76 : 75} rx="4.2" ry={ry} fill={INK} />
          <circle cx="60.5" cy="73" r="1.6" fill="#fff" />
          <circle cx="96.5" cy="73" r="1.6" fill="#fff" />
          {cheeks}
          {mood === "sad" ? (
            <path d="M74 85Q80 81 86 85" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          ) : mood === "time" ? (
            <path d="M74 82Q80 86 86 82" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          ) : (
            <path d="M73 82Q80 88 87 82" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          )}
        </>
      );
    }
  }
};

/** Our own mascot "Mầm": a folded-leaf head with glasses and a bulb bud, in a blue tunic. Its face follows the learner's state. */
export const Mascot = ({ mood, size = 80 }: { mood: MascotMood; size?: number }) => {
  const bobbing = mood === "cheer" || mood === "happy";
  const lift = mood === "cheer" ? "translate(0 -10)" : undefined;
  const leafDrop = mood === "sad" ? 5 : 0;
  return (
    <svg
      className={`pr-mascot${bobbing ? " pr-bob" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      role="img"
      aria-label={`Nhân vật Mầm, vẻ mặt ${MOOD_LABEL[mood]}`}
    >
      <ellipse cx="80" cy={mood === "cheer" ? 148 : 146} rx={mood === "cheer" ? 22 : 34} ry={mood === "cheer" ? 4.5 : 6} fill="#d8e6da" />
      {mood === "cheer" && <path d="M80 2V6M66 6L69 9M94 6L91 9M61 15H65M99 15H95" stroke={SUN} strokeWidth="2.8" strokeLinecap="round" />}
      <g transform={lift}>
        <rect x="57" y="131" width="18" height="12" rx="6" fill={CORAL} {...stroke} />
        <rect x="85" y="131" width="18" height="12" rx="6" fill={CORAL} {...stroke} />
        <Arms mood={mood} />
        <path d="M54 96H106L110 132C110 134 108 135 105 135H55C52 135 50 134 50 132Z" fill={SKY} {...stroke} />
        <path d="M74 96H86V131L80 125L74 131Z" fill={SUN} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M80 34V22" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d={`M80 27C70 ${20 + leafDrop} 58 ${21 + leafDrop} 56 ${28 + leafDrop * 1.4}C62 ${33 + leafDrop} 72 ${32 + leafDrop * 0.6} 80 28Z`} fill={MINT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d={`M80 27C90 ${20 + leafDrop} 102 ${21 + leafDrop} 104 ${28 + leafDrop * 1.4}C98 ${33 + leafDrop} 88 ${32 + leafDrop * 0.6} 80 28Z`} fill={MINT_DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="80" cy="16" r={mood === "cheer" ? 7.5 : 7} fill={SUN} stroke={INK} strokeWidth="2.6" />
        <path d="M80 35C62 35 41 31 36 37C34 55 38 82 43 95C55 99 68 98 80 96Z" fill={MINT} {...stroke} />
        <path d="M80 35C98 35 119 31 124 37C126 55 122 82 117 95C105 99 92 98 80 96Z" fill={MINT_DARK} {...stroke} />
        {mood === "worry" && (
          <path d="M128 52C128 52 134 61 134 65C134 68.5 131.3 71 128 71C124.7 71 122 68.5 122 65C122 61 128 52 128 52Z" fill={SKY} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        )}
        <circle cx="63" cy="49" r="10.5" fill={SKY} fillOpacity=".35" stroke={INK} strokeWidth="2.8" />
        <circle cx="97" cy="49" r="10.5" fill={SKY} fillOpacity=".35" stroke={INK} strokeWidth="2.8" />
        <path d="M73.5 49H86.5" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="60" cy="46" r="2.2" fill="#fff" />
        <circle cx="94" cy="46" r="2.2" fill="#fff" />
        <Face mood={mood} />
      </g>
    </svg>
  );
};
