import type { DuelGame } from "@ielts/shared";
import { useRouter } from "expo-router";

import { useSession } from "../../../lib/session";
import { useDuelEnabled } from "../../../lib/use-duel-enabled";
import { DuelButton } from "../start/start-screen";
import { DUEL_INFO } from "./info";
import { DUEL_UIS } from "./registry";

function EntryButton({ game }: { game: DuelGame }) {
  const router = useRouter();
  const { user } = useSession();
  const { availability } = useDuelEnabled(user?.id ?? null);
  if (availability.kind !== "on" || !availability.games[game]) return null;
  return <DuelButton onPress={() => router.push(DUEL_INFO[game].route)} />;
}

/** The way into a game's duel: there while its switch is on and this build has its screens. */
export function DuelEntry({ game }: { game: DuelGame }) {
  return DUEL_UIS[game] ? <EntryButton game={game} /> : null;
}
