export type MascotMood = "happy" | "cheer" | "sad" | "worry" | "time";

export const MOOD_LABEL: Record<MascotMood, string> = {
  happy: "vui",
  cheer: "rất vui",
  sad: "buồn",
  worry: "lo lắng",
  time: "sốt ruột",
};

const INK = "#5a3a00";

const Mouth = ({ mood }: { mood: MascotMood }) => {
  switch (mood) {
    case "happy": return <path d="M40 66q10 11 20 0" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />;
    case "cheer": return <path d="M38 64q12 18 24 0z" fill="#7a2a1d" stroke={INK} strokeWidth="3" strokeLinejoin="round" />;
    case "sad": return <path d="M41 72q9-9 18 0" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />;
    case "worry": return <ellipse cx="50" cy="70" rx="5" ry="6" fill="#7a2a1d" />;
    case "time": return <path d="M42 70q4-3 8 0t8 0" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />;
  }
};

/** Our own mascot "Mầm": a round yellow sprout whose face follows the learner's state. */
export const Mascot = ({ mood, size = 80 }: { mood: MascotMood; size?: number }) => {
  const eyeY = mood === "sad" ? 55 : 52;
  const bobbing = mood === "cheer" || mood === "happy";
  return (
    <svg
      className={`pr-mascot${bobbing ? " pr-bob" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Nhân vật Mầm, vẻ mặt ${MOOD_LABEL[mood]}`}
    >
      <path d="M50 24c-2-10-10-15-18-14 1 9 8 15 18 14z" fill="#35c47b" />
      <path d="M50 24c2-12 12-17 22-14-2 10-10 16-22 14z" fill="#22b573" />
      <ellipse cx="50" cy="92" rx="26" ry="5" fill="rgba(0,0,0,.12)" />
      <ellipse cx="50" cy="60" rx="38" ry="34" fill="#d99a00" />
      <ellipse cx="50" cy="57" rx="38" ry="34" fill="#ffc21a" />
      <ellipse cx="34" cy="38" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-20 34 38)" />
      <circle cx="26" cy="66" r="5" fill="#ff8f80" opacity=".7" />
      <circle cx="74" cy="66" r="5" fill="#ff8f80" opacity=".7" />
      {mood === "cheer" ? (
        <path d="M32 54q6-8 12 0M56 54q6-8 12 0" stroke="#3a2500" strokeWidth="4" strokeLinecap="round" fill="none" />
      ) : (
        <>
          <ellipse cx="38" cy={eyeY} rx="7" ry="8.5" fill="#fff" />
          <ellipse cx="62" cy={eyeY} rx="7" ry="8.5" fill="#fff" />
          <circle cx="39" cy={eyeY + 1} r="4" fill="#3a2500" />
          <circle cx="61" cy={eyeY + 1} r="4" fill="#3a2500" />
          <circle cx="40.5" cy={eyeY - 1} r="1.4" fill="#fff" />
          <circle cx="62.5" cy={eyeY - 1} r="1.4" fill="#fff" />
        </>
      )}
      {(mood === "sad" || mood === "worry") && (
        <path d="M30 44l10-4M70 44l-10-4" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      )}
      <Mouth mood={mood} />
      {(mood === "worry" || mood === "time") && <path d="M80 36q4 7 0 10q-4-3 0-10z" fill="#7cc4ff" />}
    </svg>
  );
};
