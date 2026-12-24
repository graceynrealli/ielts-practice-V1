"use client";

import { useRef, useState } from "react";
import { IPA_SOUNDS, IPA_SOUND_GROUPS, SPEEDS, audioSrc, poseAt, soundAudioId, wordAudioId, type IpaSound, type Speed } from "@ielts/shared";
import { speak } from "../../lib/speak";
import { MouthDiagram } from "./mouth-diagram";
import { usePlayback } from "./use-playback";

const SIDE_BY_SIDE = "(min-width: 800px)";

const runOf = (s: IpaSound) => ({ src: audioSrc(soundAudioId(s.id)), span: s.span, keyAt: s.keyAt });

export const IpaChart = () => {
  const [sound, setSound] = useState<IpaSound>(IPA_SOUNDS[0]!);
  const [speed, setSpeed] = useState<Speed>(1);
  const { progress, play, say } = usePlayback(speed, IPA_SOUNDS[0]!.keyAt);
  const panel = useRef<HTMLElement>(null);

  const choose = (next: IpaSound) => {
    setSound(next);
    play(runOf(next));
    if (!window.matchMedia(SIDE_BY_SIDE).matches) panel.current?.scrollIntoView({ block: "start" });
  };

  /** The recorded file; the browser's own voice only if it cannot be played. */
  const sayWord = (word: string) => say(audioSrc(wordAudioId(word)), () => speak(word, true));

  return (
    <div className="ipa">
      <div className="ipa-groups">
        {IPA_SOUND_GROUPS.map(({ group, title }) => (
          <section key={group}>
            <h2>{title}</h2>
            {group === "consonant" && <p className="muted">Ô nền xanh là âm hữu thanh (dây thanh rung), ô nền trắng là âm vô thanh.</p>}
            <ul className="ipa-grid">
              {IPA_SOUNDS.filter((s) => s.group === group).map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={group === "consonant" && s.frames.some((f) => f.pose.voiced) ? "ipa-cell ipa-cell-voiced" : "ipa-cell"}
                    aria-pressed={s.id === sound.id}
                    onClick={() => choose(s)}
                  >
                    <strong lang="en-fonipa">{s.symbol}</strong>
                    <span lang="en">{s.examples[0]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section ref={panel} className="card ipa-panel">
        <h2 aria-live="polite"><span lang="en-fonipa">/{sound.symbol}/</span> <span className="muted">{sound.kind}</span></h2>
        <MouthDiagram pose={poseAt(sound.frames, progress)} label={`Hình cắt miệng khi đọc âm ${sound.symbol}`} />
        <div className="ipa-controls">
          <button type="button" className="btn" onClick={() => play(runOf(sound))}>▶ Nghe và xem</button>
          <div className="ipa-speeds" role="group" aria-label="Tốc độ">
            {SPEEDS.map((s) => (
              <button key={s} type="button" aria-pressed={s === speed} onClick={() => setSpeed(s)}>{s}x</button>
            ))}
          </div>
        </div>
        <progress className="ipa-progress" max={1} value={progress} aria-label="Tiến trình" />
        <ol>{sound.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="ipa-tip">{sound.tip}</p>
        <div className="ipa-words">
          {sound.examples.map((word) => (
            <button key={word} type="button" lang="en" onClick={() => sayWord(word)}>🔊 {word}</button>
          ))}
        </div>
      </section>
    </div>
  );
};
