import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Text } from "../text";
import type { AsyncState } from "../../lib/use-async";
import { GameCard } from "../game/card";
import { ErrorView, LoadingView } from "../state-view";
import { game } from "../theme";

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
    <GameCard>
      <Text style={styles.cardTitle} accessibilityRole="header">{title}</Text>
      {children}
    </GameCard>
  );
}

export const cardStyles = StyleSheet.create({
  muted: { fontSize: 16, fontWeight: "600", color: game.muted },
  strong: { fontSize: 18, fontWeight: "900", color: game.ink },
});

const styles = StyleSheet.create({
  cardTitle: { fontSize: 18, fontWeight: "900", color: game.ink },
});
