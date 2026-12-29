import { type DuelView } from "@ielts/shared";

import { Text } from "../../../text";
import { sidesOf } from "./hud";
import { duelStyles } from "./parts";
import { useSecondsLeft } from "./use-seconds-left";

function Waiting({ name, endsAt, clockOffset }: { name: string; endsAt: string; clockOffset: number }) {
  const left = useSecondsLeft(endsAt, clockOffset);
  return (
    <Text style={duelStyles.alert} accessibilityRole="alert">
      {`${name} mất mạng. Giữ chỗ thêm ${left} giây. Nếu bạn ấy không quay lại, bạn thắng. Trận bị hủy nếu chưa ai nộp từ nào hoặc do máy chủ gặp lỗi.`}
    </Text>
  );
}

/** Says the other player lost the connection. The match goes on, so it must not cover the board. */
export function LostOverlay({ view, clockOffset }: { view: DuelView; clockOffset: number }) {
  const { other } = sidesOf(view);
  if (!other || other.connected || !other.graceEndsAt) return null;
  return <Waiting name={other.nickname} endsAt={other.graceEndsAt} clockOffset={clockOffset} />;
}
