import { GHEPCHU_DUEL_RULES, GHEPCHU_RULES, type DuelView } from "@ielts/shared";
import { StyleSheet, View } from "react-native";

import { api } from "../../../../lib/api";
import { LoadingView } from "../../../state-view";
import { Text } from "../../../text";
import { duelStyles } from "../../duel/parts";
import { defineDuelUi, type DuelMatchProps, type DuelOptionsProps } from "../../duel/types";
import { Button } from "../ui";
import { Play } from "./play";
import { Result } from "./result";
import { Reveal } from "./reveal";

type Size = (typeof GHEPCHU_DUEL_RULES.sizes)[number];

function SizeOptions({ value, onChange }: DuelOptionsProps<Size>) {
  return (
    <>
      <Text style={duelStyles.heading}>Số từ</Text>
      <View style={styles.row}>
        {GHEPCHU_DUEL_RULES.sizes.map((size) => (
          <View key={size} style={styles.flex}>
            <Button label={`${size} từ`} tone={value === size ? "sun" : "plain"} selected={value === size} onPress={() => onChange(size)} />
          </View>
        ))}
      </View>
    </>
  );
}

/** A match after its countdown: word by word, then the result. */
function Match(props: DuelMatchProps<DuelView>) {
  const { view, session, clockOffset, offline, onLeave } = props;
  const match = view.match!;
  if (match.result) return <Result key={match.matchId} {...props} />;
  if (!match.puzzle) return <LoadingView />;
  if (match.reveal) return <Reveal key={match.roundIndex} view={view} clockOffset={clockOffset} onLeave={onLeave} />;
  return <Play key={`${match.matchId}:${match.roundIndex}`} view={view} session={session} clockOffset={clockOffset} offline={offline} onLeave={onLeave} />;
}

/** Đấu Ghép chữ: its screens in the duel frame. */
export const ghepChuDuelUi = defineDuelUi<DuelView, Size>({
  title: "Đấu Ghép chữ",
  tagline: "2 người, cùng từ, cùng lúc",
  loadTopics: async () =>
    (await api.getGhepChuProgress(-new Date().getTimezoneOffset())).topics.filter((t) => t.total >= GHEPCHU_RULES.minWords).map((t) => t.key),
  Options: SizeOptions,
  defaultOptions: GHEPCHU_DUEL_RULES.sizes[0],
  // No `game`: this is the body a server of before reads as Ghép chữ.
  createInput: (topic, size) => (topic ? { size, topic } : { size }),
  settingsSummary: (view, topic) => `${topic} · ${view.settings.size} từ · ${GHEPCHU_DUEL_RULES.roundMs / 1000} giây mỗi từ`,
  rulesText: "Mỗi từ nộp 1 lần. Đúng được 1 điểm. Bằng điểm thì ai nhanh hơn thắng.",
  leaveWarning: "Nếu chưa ai nộp từ nào thì trận bị hủy, không ai thua.",
  Match,
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
});
