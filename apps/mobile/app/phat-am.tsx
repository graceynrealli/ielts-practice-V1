import { IPA_SOUNDS, SPEEDS, poseAt, soundAudioId, wordAudioId, type IpaSound, type Speed } from "@ielts/shared";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MouthDiagram } from "../components/ipa/mouth-diagram";
import { SoundGrid } from "../components/ipa/sound-grid";
import { Text } from "../components/text";
import { MIN_TAP, game, radius } from "../components/theme";
import { useIpaPlayback } from "../lib/use-ipa-playback";

const PADDING = 16;
/** The diagram stays on screen above the grid, so it takes at most this share of the height. */
const DIAGRAM_MAX_HEIGHT = 0.28;
const DIAGRAM_RATIO = 4 / 3;

export default function PronunciationScreen() {
  const router = useRouter();
  const [sound, setSound] = useState<IpaSound>(IPA_SOUNDS[0]!);
  const [speed, setSpeed] = useState<Speed>(1);
  const { progress, play, say } = useIpaPlayback(speed, IPA_SOUNDS[0]!.keyAt);
  const { width, height } = useWindowDimensions();
  const diagramWidth = Math.min(width - PADDING * 2, height * DIAGRAM_MAX_HEIGHT * DIAGRAM_RATIO);
  const exit = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

  useEffect(() => () => void Speech.stop(), []);

  const playSound = (next: IpaSound) => play(soundAudioId(next.id), next);
  const choose = (next: IpaSound) => {
    setSound(next);
    playSound(next);
  };
  /** The recorded file; the phone's own voice only if there is none. */
  const sayWord = (word: string) => {
    if (!say(wordAudioId(word))) Speech.speak(word, { language: "en-US", rate: speed });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={exit} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">Bảng IPA</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} stickyHeaderIndices={[0]}>
        <View style={styles.sticky}>
          <Text style={styles.symbol} accessibilityLiveRegion="polite">
            /{sound.symbol}/ <Text style={styles.kind}>{sound.kind}</Text>
          </Text>
          <View style={styles.center}>
            <MouthDiagram pose={poseAt(sound.frames, progress)} label={`Hình cắt miệng khi đọc âm ${sound.symbol}`} width={diagramWidth} />
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.controls}>
            <Pressable style={styles.play} onPress={() => playSound(sound)} accessibilityRole="button" accessibilityLabel="Nghe và xem">
              <Text style={styles.playText}>▶ Nghe</Text>
            </Pressable>
            {SPEEDS.map((s) => (
              <Pressable
                key={s}
                style={[styles.chip, s === speed && styles.chipOn]}
                onPress={() => setSpeed(s)}
                accessibilityRole="button"
                accessibilityLabel={`Tốc độ ${s}x`}
                accessibilityState={{ selected: s === speed }}
              >
                <Text style={styles.chipText}>{s}x</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.words}>
          {sound.examples.map((word) => (
            <Pressable key={word} style={styles.word} onPress={() => sayWord(word)} accessibilityRole="button" accessibilityLabel={`Nghe từ ${word}`}>
              <Text style={styles.wordText}>🔊 {word}</Text>
            </Pressable>
          ))}
        </View>
        {sound.steps.map((step, i) => (
          <Text key={step} style={styles.step}>{i + 1}. {step}</Text>
        ))}
        <Text style={styles.tip}>{sound.tip}</Text>
        <Text style={styles.note}>Tiếng do máy đọc; một số âm có kèm một nguyên âm ngắn. Nghe thêm từ ví dụ để chắc.</Text>
        <SoundGrid selectedId={sound.id} onChoose={choose} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: PADDING },
  back: { minWidth: MIN_TAP, minHeight: MIN_TAP, justifyContent: "center" },
  backText: { fontSize: 32, fontWeight: "900", color: game.ink },
  title: { fontSize: 22, fontWeight: "900", color: game.ink },
  content: { paddingHorizontal: PADDING, paddingBottom: 32, gap: 12 },
  sticky: { gap: 6, paddingBottom: 8, backgroundColor: game.bg, borderBottomWidth: 2, borderBottomColor: game.line },
  symbol: { fontSize: 28, fontWeight: "900", color: game.ink },
  kind: { fontSize: 15, fontWeight: "700", color: game.muted },
  center: { alignItems: "center" },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: game.line, overflow: "hidden" },
  fill: { height: 6, backgroundColor: game.mintDark },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" },
  play: { minHeight: MIN_TAP, paddingHorizontal: 14, justifyContent: "center", borderRadius: 14, backgroundColor: game.mint, borderBottomWidth: 4, borderColor: game.mintDark },
  playText: { fontSize: 16, fontWeight: "900", color: game.onMint },
  chip: { minHeight: MIN_TAP, minWidth: MIN_TAP, paddingHorizontal: 6, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 2, borderColor: game.line, backgroundColor: game.card },
  chipOn: { backgroundColor: game.mintSoft, borderColor: game.mintDark },
  chipText: { fontSize: 14, fontWeight: "900", color: game.ink },
  words: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  word: { minHeight: MIN_TAP, paddingHorizontal: 14, justifyContent: "center", borderRadius: 14, borderWidth: 2, borderColor: game.line, backgroundColor: game.card },
  wordText: { fontSize: 16, fontWeight: "700", color: game.ink },
  step: { fontSize: 16, color: game.ink },
  tip: { fontSize: 16, color: game.ink, backgroundColor: game.sunSoft, borderRadius: radius.card, padding: 12 },
  note: { fontSize: 13, color: game.muted },
});
