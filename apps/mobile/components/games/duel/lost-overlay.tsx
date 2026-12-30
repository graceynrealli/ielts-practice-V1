import { type DuelRoomView } from "@ielts/shared";

import { Text } from "../../text";
import { duelStyles, sidesOf } from "./parts";
import { useSecondsLeft } from "./use-seconds-left";

function Waiting({ name, endsAt, clockOffset, note }: { name: string; endsAt: string; clockOffset: number; note: string }) {
  const left = useSecondsLeft(endsAt, clockOffset);
  return (
    <Text style={duelStyles.alert} accessibilityRole="alert">
      {`${name} mất mạng. Giữ chỗ thêm ${left} giây. ${note}`}
    </Text>
  );
}

/** Says the other player lost the connection. The match goes on, so it must not cover the board. */
export function LostOverlay({ view, clockOffset, note }: { view: DuelRoomView; clockOffset: number; note: string }) {
  const { other } = sidesOf(view);
  if (!other || other.connected || !other.graceEndsAt) return null;
  return <Waiting name={other.nickname} endsAt={other.graceEndsAt} clockOffset={clockOffset} note={note} />;
}
