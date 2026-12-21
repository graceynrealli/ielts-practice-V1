#!/usr/bin/env python3
"""Generates pronunciation audio (FEAT-018) with the free Piper TTS, American English voice en_US-ljspeech.

Reads one word or phrase per line from content/ipa/words.txt and writes apps/web/public/audio/ipa/<id>.mp3, where
<id> is the text lowercased with spaces turned into hyphens (so "think" is used in lessons as audio "ipa/think").
Existing files are kept unless --force is given. No API key is needed; the voice model is downloaded once.

Setup:  python3 -m venv /tmp/piper && /tmp/piper/bin/pip install piper-tts
        (voice) curl -L -o /tmp/piper/m.onnx{,.json} \
          https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx{,.json}
Usage:  /tmp/piper/bin/python scripts/generate-ipa-audio.py [--model /tmp/piper/m.onnx] [--force]   (needs ffmpeg)
A person must listen to every new file before it is merged (see FEAT-018 R3).
"""
import argparse
import os
import re
import subprocess
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORDS = os.path.join(ROOT, "content/ipa/words.txt")
OUT = os.path.join(ROOT, "apps/web/public/audio/ipa")


def audio_id(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="/tmp/piper/m.onnx")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    from piper import PiperVoice  # imported late so --help works without piper

    voice = PiperVoice.load(args.model)
    os.makedirs(OUT, exist_ok=True)
    with open(WORDS, encoding="utf-8") as f:
        lines = [ln.strip() for ln in f if ln.strip() and not ln.startswith("#")]
    for text in lines:
        target = os.path.join(OUT, audio_id(text) + ".mp3")
        if os.path.exists(target) and not args.force:
            continue
        with tempfile.TemporaryDirectory() as tmp:
            wav = os.path.join(tmp, "a.wav")
            with wave.open(wav, "wb") as w:
                voice.synthesize_wav(text, w)
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "48k", target], check=True
            )
        print("wrote", target)


if __name__ == "__main__":
    main()
