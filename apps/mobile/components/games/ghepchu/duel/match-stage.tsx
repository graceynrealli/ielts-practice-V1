import { type DuelSession, type DuelView } from "@ielts/shared";
import { ScrollView } from "react-native";

import { Text } from "../../../text";
import { Button } from "../ui";
import { duelStyles } from "./parts";

export type MatchStageProps = { view: DuelView; session: DuelSession; clockOffset: number; onLeave: () => void };

/** Placeholder for the playing and result screens (FEAT-024 T8), which replace this component. */
export function MatchStage({ view, onLeave }: MatchStageProps) {
  const running = view.match?.status === "in_progress";
  return (
    <ScrollView contentContainerStyle={duelStyles.content}>
      <Text style={duelStyles.title} accessibilityRole="header">{running ? "Trận đã bắt đầu" : "Trận đã kết thúc"}</Text>
      <Text style={duelStyles.note}>Màn chơi trên app đang được làm.</Text>
      <Button label={running ? "Thoát trận" : "Rời phòng"} onPress={onLeave} />
    </ScrollView>
  );
}
