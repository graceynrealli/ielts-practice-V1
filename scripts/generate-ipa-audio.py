#!/usr/bin/env python3
"""Generates the example-word audio (FEAT-018) with the free Piper TTS, American voice en_US-libritts_r, speaker 0.

Reads one word or phrase per line from content/ipa/words.txt and writes apps/web/public/audio/ipa/<id>.mp3, where
<id> is the text lowercased with spaces turned into hyphens (so "think" is used in lessons as audio "ipa/think"),
then copies the folder into the app. Existing files are kept unless --force is given. No API key is needed.

The committed files were picked from many takes (the voice is random), so --force replaces checked audio with
unchecked audio. The single sounds (sound-<id>.mp3) were picked and cut by hand and are not generated here;
this script only copies them to the app.

Setup:  python3 -m venv /tmp/piper && /tmp/piper/bin/pip install piper-tts
        (voice) curl -L -o /tmp/piper/m.onnx{,.json} \
          https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx{,.json}
Usage:  /tmp/piper/bin/python scripts/generate-ipa-audio.py [--model /tmp/piper/m.onnx] [--force]   (needs ffmpeg)
A person must listen to every new file before it is merged (see FEAT-018 R3).
"""
import argparse
import os
import re
import shutil
import subprocess
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORDS = os.path.join(ROOT, "content/ipa/words.txt")
OUT = os.path.join(ROOT, "apps/web/public/audio/ipa")
# the app bundles its own copy, the same way generate-sounds.py does
APP_OUT = os.path.join(ROOT, "apps/mobile/assets/audio/ipa")
# Metro only bundles files named in a require(), so the app needs them listed
APP_TABLE = os.path.join(ROOT, "apps/mobile/lib/ipa-audio.ts")
SPEAKER = 0
# cut leading and trailing silence, then even out the loudness
FILTERS = (
    "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
    "silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-18:TP=-2"
)


def audio_id(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def lines_of(path: str) -> list[str]:
    with open(path, encoding="utf-8") as f:
        return [ln.strip() for ln in f if ln.strip() and not ln.startswith("#")]


def encode(wav: str, target: str) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", FILTERS, "-ar", "22050", "-ac", "1", "-b:a", "48k", target],
        check=True,
    )
    print("wrote", target)


def write_app_table() -> None:
    names = sorted(f[: -len(".mp3")] for f in os.listdir(APP_OUT) if f.endswith(".mp3"))
    rows = "".join(f'  "ipa/{n}": require("../assets/audio/ipa/{n}.mp3"),\n' for n in names)
    with open(APP_TABLE, "w", encoding="utf-8") as f:
        f.write("// Written by scripts/generate-ipa-audio.py. Do not edit by hand.\n")
        f.write("/* eslint-disable @typescript-eslint/no-require-imports -- Metro needs a literal require per file */\n")
        f.write("export const IPA_AUDIO: Readonly<Record<string, number>> = {\n" + rows + "};\n")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="/tmp/piper/m.onnx")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    from piper import PiperVoice, SynthesisConfig  # imported late so --help works without piper

    voice = PiperVoice.load(args.model)
    config = SynthesisConfig(speaker_id=SPEAKER)
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "a.wav")
        for text in lines_of(WORDS):
            target = os.path.join(OUT, audio_id(text) + ".mp3")
            if os.path.exists(target) and not args.force:
                continue
            with wave.open(wav, "wb") as w:
                voice.synthesize_wav(text, w, syn_config=config)
            encode(wav, target)
    shutil.copytree(OUT, APP_OUT, dirs_exist_ok=True)
    write_app_table()


if __name__ == "__main__":
    main()
