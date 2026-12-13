#!/usr/bin/env python3
"""Generates the app's sound effects from scratch (FEAT-015).

Every sound is synthesised here (sine bells and soft tones), so the files are original work with no third-party
licence and nothing copied from another app. To use better recordings later, drop files with the same names
into apps/web/public/sounds and apps/mobile/assets/sounds: no code change is needed.

Usage: python3 scripts/generate-sounds.py   (needs numpy and ffmpeg)
"""
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 32000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIRS = [os.path.join(ROOT, "apps/web/public/sounds"), os.path.join(ROOT, "apps/mobile/assets/sounds")]


def note(freq, dur, start=0.0, amp=0.5, bell=True, decay=6.0, wave_kind="sine"):
    """One note as (start_sample, samples). `bell` adds soft overtones; `decay` is the exponential fade rate."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    if wave_kind == "tri":
        sig = 2 * np.abs(2 * ((t * freq) % 1) - 1) - 1
    elif wave_kind == "square":
        sig = np.sign(np.sin(2 * np.pi * freq * t)) * 0.5
    else:
        sig = np.sin(2 * np.pi * freq * t)
        if bell:
            sig += 0.35 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 9) + 0.15 * np.sin(2 * np.pi * freq * 3.01 * t) * np.exp(-t * 14)
    attack = np.minimum(1, t / 0.006)
    env = attack * np.exp(-t * decay)
    tail = np.minimum(1, (dur - t) / 0.02)  # no click at the end
    return int(start * SR), amp * sig * env * tail


def mix(notes, total):
    out = np.zeros(int(SR * total))
    for s, x in notes:
        end = min(len(out), s + len(x))
        out[s:end] += x[: end - s]
    peak = np.max(np.abs(out))
    return out / peak * 0.9 if peak > 0 else out


C5, E5, G5, B5, C6, D6, E6, G6, C7, E7 = 523.25, 659.25, 783.99, 987.77, 1046.5, 1174.66, 1318.5, 1567.98, 2093.0, 2637.0

SOUNDS = {
    "tap": mix([note(660, 0.07, amp=0.6, bell=False, decay=40)], 0.08),
    "correct": mix([note(C6, 0.5, 0.0, 0.6, decay=7), note(G6, 0.55, 0.1, 0.6, decay=6)], 0.7),
    "wrong": mix([note(330, 0.28, 0.0, 0.7, wave_kind="tri", decay=5), note(247, 0.4, 0.14, 0.7, wave_kind="tri", decay=5)], 0.6),
    "timeout": mix([note(196, 0.18, 0.0, 0.7, wave_kind="tri", decay=7), note(196, 0.18, 0.22, 0.7, wave_kind="tri", decay=7), note(147, 0.4, 0.44, 0.7, wave_kind="tri", decay=5)], 0.9),
    "combo5": mix([note(f, 0.35, i * 0.07, 0.55, decay=7) for i, f in enumerate([C6, E6, G6, C7])], 0.8),
    "combo10": mix([note(f, 0.45, i * 0.065, 0.5, decay=6) for i, f in enumerate([C6, E6, G6, C7, E7])] + [note(C7 * 1.5, 0.6, 0.33, 0.3, decay=5)], 1.1),
    "levelPass": mix([note(f, 0.55, i * 0.12, 0.5, decay=4.5) for i, f in enumerate([C5, E5, G5])] + [note(C6, 0.9, 0.36, 0.6, decay=3.5), note(E6, 0.9, 0.36, 0.35, decay=3.5)], 1.3),
    "levelFail": mix([note(f, 0.5, i * 0.2, 0.6, wave_kind="tri", decay=4) for i, f in enumerate([392.0, 329.63, 261.63])], 1.1),
    "perfect": mix(
        [note(f, 0.5, i * 0.1, 0.5, decay=4.5) for i, f in enumerate([C5, E5, G5, C6, E6])]
        + [note(G6, 1.0, 0.5, 0.55, decay=3), note(C7, 1.0, 0.5, 0.45, decay=3), note(E7, 0.9, 0.62, 0.3, decay=3.5)],
        1.7,
    ),
}


def main():
    for d in OUT_DIRS:
        os.makedirs(d, exist_ok=True)
    for name, data in SOUNDS.items():
        with tempfile.TemporaryDirectory() as tmp:
            wav_path = os.path.join(tmp, f"{name}.wav")
            with wave.open(wav_path, "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(SR)
                w.writeframes((np.clip(data, -1, 1) * 32767).astype("<i2").tobytes())
            for d in OUT_DIRS:
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path, "-codec:a", "libmp3lame", "-b:a", "64k", os.path.join(d, f"{name}.mp3")], check=True)
        print("wrote", name)


if __name__ == "__main__":
    main()
