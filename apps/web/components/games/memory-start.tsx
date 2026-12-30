import { DuelEntry } from "./duel/entry";
import { Reward, SoloButton, StartShell } from "./start/start-screen";

/** A pair face up among cards face down: what the game is, before it starts. */
const SAMPLES = [{ text: "apple", lang: "en" }, { text: null }, { text: "quả táo", lang: "vi" }, { text: null }] as const;

export const MemoryStart = ({ onStart }: { onStart: () => void }) => (
  <StartShell title="Lật thẻ" tagline="Nhìn thật nhanh, rồi lật từng đôi.">
    <SoloButton onClick={onStart} />
    <DuelEntry game="memory" />
    <Reward />
    <div className="gc-samples" aria-hidden="true">
      {SAMPLES.map((card, i) => (card.text ? <span key={i} lang={card.lang}>{card.text}</span> : <span key={i} data-down="true">?</span>))}
    </div>
    <p className="gc-reward">Mỗi đôi gồm một từ tiếng Anh và một nghĩa tiếng Việt.</p>
  </StartShell>
);
