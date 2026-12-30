import { GAME_START_TEXT, TOPIC_PATH_SWAY, VOCAB_TOPIC_FALLBACK_ICON, VOCAB_TOPIC_ICONS } from "@ielts/shared";
import { useContext, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { Mascot } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { MockButton } from "../word-search-ui";

/** Ghép chữ's garden sky, the same colours as the web screen. */
const SKY = "#dff4ff";
const HILL = "#8ddb7c";
const TITLE = "#1c5c3a";

const NO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };

const DISCS = [[game.sun, game.sunDark], [game.sky, game.skyDark], [game.mint, game.mintDark]] as const;

type ShellProps = {
  title: string;
  tagline: string;
  onClose: () => void;
  /** Left of the close button, e.g. the hint balance. */
  hud?: ReactNode;
  children: ReactNode;
};

/** The screen before a ván, shared by every game. */
export function StartShell({ title, tagline, onClose, hud, children }: ShellProps) {
  // The routes wrap this in a SafeAreaView of another colour: the garden reaches under the notch and home bar.
  const insets = useContext(SafeAreaInsetsContext) ?? NO_INSETS;
  return (
    <View style={[styles.screen, { marginTop: -insets.top, marginBottom: -insets.bottom }]}>
      <View style={styles.hill} pointerEvents="none" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: 16 + insets.top, paddingBottom: 16 + insets.bottom }]}>
        <View style={styles.hud}>
          {hud ?? <View />}
          <MockButton accessibilityLabel="Đóng" onPress={onClose}>
            <Text style={styles.strong}>✕</Text>
          </MockButton>
        </View>
        <View style={styles.hero}>
          <Mascot mood="happy" size={88} decorative still />
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Text style={styles.text}>{tagline}</Text>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

/** Playing alone: the one filled button of the screen. */
export function SoloButton({ note, busy = false, onPress }: { note?: string; busy?: boolean; onPress: () => void }) {
  const label = busy ? "Đang chia từ..." : GAME_START_TEXT.solo;
  return (
    <MockButton accessibilityLabel={label} accessibilityState={{ disabled: busy }} disabled={busy} onPress={onPress} edge={game.mintDark} depth={5} style={styles.solo}>
      <Text style={styles.soloText}>{label}</Text>
      {note ? <Text style={styles.soloNote}>{note}</Text> : null}
    </MockButton>
  );
}

export function DuelButton({ onPress }: { onPress: () => void }) {
  return (
    <MockButton accessibilityLabel={GAME_START_TEXT.duel} onPress={onPress} edge={game.skyDark} style={styles.duel}>
      <Text style={styles.duelText}>{GAME_START_TEXT.duel}</Text>
    </MockButton>
  );
}

export function Pill({ text }: { text: string }) {
  return <Text style={styles.pill}>{text}</Text>;
}

export type TopicNode = { key: string; name: string; small: string; label: string; disabled?: boolean; extra?: ReactNode };

export function TopicPath({ nodes, onPick }: { nodes: readonly TopicNode[]; onPick: (key: string) => void }) {
  return (
    <View style={styles.path}>
      <Text style={styles.text}>{GAME_START_TEXT.pickTopic}</Text>
      {nodes.map((node, i) => {
        const [bg, edge] = DISCS[i % DISCS.length]!;
        return (
          <MockButton
            key={node.key}
            accessibilityLabel={node.label}
            accessibilityState={{ disabled: node.disabled ?? false }}
            disabled={node.disabled}
            depth={0}
            onPress={() => onPick(node.key)}
            style={[styles.node, { transform: [{ translateX: Math.round(Math.sin(i * 1.1) * TOPIC_PATH_SWAY) }] }, node.disabled && styles.locked]}
          >
            <View style={[styles.disc, { backgroundColor: bg, boxShadow: `0px 7px 0px ${edge}` }]}>
              <Text style={styles.icon}>{VOCAB_TOPIC_ICONS[node.key] ?? VOCAB_TOPIC_FALLBACK_ICON}</Text>
            </View>
            <Text style={styles.name}>{node.name}</Text>
            {node.extra}
            <Text style={styles.count}>{node.small}</Text>
          </MockButton>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignSelf: "stretch", overflow: "hidden", backgroundColor: SKY },
  hill: { position: "absolute", left: "-25%", right: "-25%", bottom: -160, height: 380, borderRadius: 400, backgroundColor: HILL },
  content: { width: "100%", maxWidth: 460, alignSelf: "center", padding: 16, gap: 12 },
  hud: { flexDirection: "row", justifyContent: "space-between" },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  hero: { alignItems: "center", gap: 4 },
  title: { fontSize: 36, fontWeight: "900", color: TITLE },
  text: { fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  solo: { minHeight: 68, alignSelf: "stretch", backgroundColor: game.mint, borderColor: game.mint },
  soloText: { fontSize: 22, fontWeight: "900", color: game.onMint, textAlign: "center" },
  soloNote: { fontSize: 14, fontWeight: "800", color: game.onMint, textAlign: "center" },
  duel: { minHeight: 52, alignSelf: "stretch", borderWidth: 3, borderColor: game.skyDark },
  duelText: { fontSize: 18, fontWeight: "900", color: game.ink, textAlign: "center" },
  pill: { padding: 10, borderRadius: 14, overflow: "hidden", backgroundColor: game.card, fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  path: { alignItems: "center", gap: 8 },
  node: { width: 170, backgroundColor: "transparent", borderWidth: 0, gap: 4 },
  locked: { opacity: 0.5 },
  disc: { width: 80, height: 74, borderRadius: 40, borderWidth: 4, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 32 },
  name: { marginTop: 8, paddingHorizontal: 12, borderRadius: 99, overflow: "hidden", backgroundColor: game.card, fontSize: 15, fontWeight: "900", color: game.ink },
  count: { paddingHorizontal: 8, borderRadius: 99, overflow: "hidden", backgroundColor: game.card, fontSize: 13, fontWeight: "700", color: game.ink },
});
