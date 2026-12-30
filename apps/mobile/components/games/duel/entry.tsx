import type { DuelGame } from "@ielts/shared";
import { useRouter } from "expo-router";

import { useSession } from "../../../lib/session";
import { useDuelEnabled } from "../../../lib/use-duel-enabled";
import { Button } from "../ghepchu/ui";
import { DUEL_INFO } from "./info";
import { DUEL_UIS } from "./registry";

function EntryButton({ game }: { game: DuelGame }) {
  const router = useRouter();
  const { user } = useSession();
  const { availability } = useDuelEnabled(user?.id ?? null);
  if (availability.kind !== "on" || !availability.games[game]) return null;
  return <Button label="Đấu với bạn" note="2 người, chơi online" onPress={() => router.push(DUEL_INFO[game].route)} />;
}

/** The way into a game's duel: there while its switch is on and this build has its screens. */
export function DuelEntry({ game }: { game: DuelGame }) {
  return DUEL_UIS[game] ? <EntryButton game={game} /> : null;
}
