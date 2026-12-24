import { StyleSheet, View } from "react-native";
import type { Outcome } from "@ielts/shared";

import { game } from "../../theme";

const PETALS = ["#ff6f9c", "#ffc21a", "#a77bff", "#ff8a3d", "#5ec8ff"];
const OUTCOME_TEXT: Record<Outcome, string> = { clean: "nở hoa", helped: "ra lá", revealed: "cây khô" };
/** Where the four petals sit around the heart of a flower. */
const AROUND = [{ top: -5, left: 0 }, { top: 0, left: 5 }, { top: 5, left: 0 }, { top: 0, left: -5 }];

function Plant({ outcome, index }: { outcome: Outcome; index: number }) {
  const leaf = outcome === "revealed" ? "#a9a06a" : "#4fc46f";
  return (
    <View style={styles.plant}>
      {outcome === "clean" ? (
        <View style={styles.head}>
          {AROUND.map((at, i) => <View key={i} style={[styles.petal, at, { backgroundColor: PETALS[index % PETALS.length] }]} />)}
          <View style={styles.heart} />
        </View>
      ) : (
        <View style={styles.leaves}>
          <View style={[styles.leaf, { backgroundColor: leaf, transform: [{ rotate: "35deg" }] }]} />
          <View style={[styles.leaf, { backgroundColor: leaf, transform: [{ rotate: "-35deg" }] }]} />
        </View>
      )}
      <View style={[styles.stem, outcome === "clean" && styles.tall]} />
    </View>
  );
}

/** One plot per word of the ván. */
export function Garden({ outcomes, total, current }: { outcomes: readonly Outcome[]; total: number; current: number }) {
  return (
    <View style={styles.garden}>
      {Array.from({ length: total }, (_, i) => {
        const outcome = outcomes[i];
        return (
          <View key={i} style={styles.plot} accessible accessibilityLabel={`Cây ${i + 1}: ${outcome ? OUTCOME_TEXT[outcome] : "chưa xong"}`}>
            {outcome ? <Plant outcome={outcome} index={i} /> : <View style={[styles.seed, i === current && styles.now]} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  garden: { flexDirection: "row", alignItems: "flex-end", height: 52, borderBottomWidth: 10, borderColor: "#8a5a34", borderRadius: 8 },
  plot: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  plant: { alignItems: "center" },
  head: { width: 8, height: 8, marginBottom: 2 },
  petal: { position: "absolute", width: 8, height: 8, borderRadius: 4 },
  heart: { position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff3a8" },
  leaves: { flexDirection: "row", gap: 1 },
  leaf: { width: 6, height: 10, borderRadius: 5 },
  stem: { width: 3, height: 10, backgroundColor: "#1f7a3f" },
  tall: { height: 18 },
  seed: { width: 7, height: 7, borderRadius: 4, marginBottom: 3, backgroundColor: "#0004" },
  now: { width: 11, height: 11, borderRadius: 6, backgroundColor: game.sun },
});
