import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { AsyncState } from "../../lib/use-async";
import { ErrorView, LoadingView } from "../state-view";
import { colors } from "../theme";

/** One block of the Của tôi screen: its own loading and error (with retry) state. */
export function Block<T>({ state, label, onRetry, children }: {
  state: AsyncState<T>;
  /** What is loading, e.g. "tiến độ". */
  label: string;
  onRetry: () => void;
  children: (data: T) => ReactNode;
}) {
  if (state.status === "loading") return <LoadingView label={`Đang tải ${label}...`} />;
  if (state.status === "error") return <ErrorView message={`Không tải được ${label}.`} onRetry={onRetry} />;
  return <>{children(state.data)}</>;
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">{title}</Text>
      {children}
    </View>
  );
}

export const cardStyles = StyleSheet.create({
  muted: { fontSize: 16, color: colors.muted },
  strong: { fontSize: 18, fontWeight: "700", color: colors.text },
});

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, gap: 8, backgroundColor: colors.bg },
  cardTitle: { fontSize: 20, fontWeight: "700", color: colors.text },
});
