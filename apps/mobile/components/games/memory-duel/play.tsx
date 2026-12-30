import { MEMORY_DUEL_RULES as RULES, memoryCellSize, type MemoryDuelView } from "@ielts/shared";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, View, useWindowDimensions } from "react-native";

import { Text } from "../../text";
import { game } from "../../theme";
import { LostOverlay } from "../duel/lost-overlay";
import { Avatar, sidesOf } from "../duel/parts";
import type { DuelMatchProps } from "../duel/types";
import { useSecondsLeft } from "../duel/use-seconds-left";
import { MemoryTile } from "../memory-card";
import { MockButton } from "../word-search-ui";
import { LOST_NOTE, cardLabel, faceOf, faceUpKey, helpText, memoryAckText, turnText, turnedText } from "./text";

const HURRY_SECONDS = 5;
const CARD_COUNT = RULES.pairs * 2;
const ROWS = CARD_COUNT / RULES.cols;
const SIDE = 12;
/** Header, scores, turn line and help around the board, until the board area has been measured. */
const CHROME_HEIGHT = 300;
const FELT_PAD = 14;

type Card = NonNullable<MemoryDuelView["match"]>["cards"][number];
/** What is drawn during the countdown, when the server has sent no cards yet. */
const BACKS: Card[] = Array.from({ length: CARD_COUNT }, (_, position) => ({ position, state: "down" }));

/** The shared board of a running match. Keyed by match, so nothing carries over to a rematch. */
export function Play({ view, session, clockOffset, offline, onLeave }: DuelMatchProps<MemoryDuelView>) {
  const match = view.match!;
  const { turn, turnSeat, phase, style: look } = match;
  const { me, other } = sidesOf(view);
  const name = other?.nickname ?? "Bạn kia";
  const cards = match.cards.length ? match.cards : BACKS;

  /** A new turn for the same seat, straight after the last one, means a pair was just taken. */
  const [seen, setSeen] = useState({ turn, turnSeat, hit: false });
  if (seen.turn !== turn) setSeen({ turn, turnSeat, hit: turn === seen.turn + 1 && turnSeat === seen.turnSeat });

  /** Positions asked for in this turn that may not have come back face up yet. */
  const [pending, setPending] = useState<{ turn: number; positions: number[] }>({ turn, positions: [] });
  const [problem, setProblem] = useState<{ turn: number; text: string } | null>(null);
  /** The last face of each card, so that one turning back down is not blank while it turns. */
  const faces = useRef(new Map<number, NonNullable<ReturnType<typeof faceOf>>>());

  const window = useWindowDimensions();
  const [space, setSpace] = useState({ width: window.width - 2 * SIDE, height: window.height - CHROME_HEIGHT });
  const gap = look === "hive" ? 4 : 8;
  const pad = look === "table" ? FELT_PAD : 0;
  const size = memoryCellSize(look, { width: space.width - 2 * pad, height: space.height - 2 * pad }, RULES.cols, ROWS, gap);

  const mine = turnSeat === view.you;
  const left = useSecondsLeft(match.deadlineAt, clockOffset);
  const takenCards = cards.filter((card) => card.state === "taken").length;
  const boardDone = takenCards === CARD_COUNT;
  const asked = pending.turn === turn ? pending.positions.filter((position) => cards[position]?.state === "down") : [];
  const showing = cards.filter((card) => card.state === "up").length + asked.length;
  const myMove = !offline && mine && phase === "turn" && !boardDone && left > 0;
  const canFlip = (card: Card): boolean => myMove && card.state === "down" && !asked.includes(card.position) && showing < 2;

  const status = turnText({ mine, name, phase, hit: seen.hit, timeUp: left === 0, boardDone });
  /** What turned face up in the latest change of the board; nothing for what was already up on arrival. */
  const faceUp = faceUpKey(cards);
  const [turned, setTurned] = useState({ faceUp, text: "" });
  if (turned.faceUp !== faceUp) setTurned({ faceUp, text: turnedText(cards, turned.faceUp) });
  /** One announcement for both: a second call would cut the first one off. */
  const said = useRef({ cards: "", status: "" });
  useEffect(() => {
    const news = [turned.text !== said.current.cards && turned.text, status !== said.current.status && status].filter(Boolean);
    said.current = { cards: turned.text, status };
    if (news.length) AccessibilityInfo.announceForAccessibility(news.join(". "));
  }, [turned.text, status]);

  const flip = async (position: number): Promise<void> => {
    setProblem(null);
    setPending((was) => ({ turn, positions: [...(was.turn === turn ? was.positions : []), position] }));
    // The key carries the turn: the same card in a later turn is a new move.
    const reply = await session.move("duel:flip", `${turn}:${position}`, { turn, position });
    const text = memoryAckText(reply);
    if (text === null) return;
    setPending((was) => ({ ...was, positions: was.positions.filter((other) => other !== position) }));
    setProblem({ turn, text });
  };

  const tile = (card: Card) => {
    const face = faceOf(card);
    if (face) faces.current.set(card.position, face);
    const last = faces.current.get(card.position) ?? { side: "word" as const, text: "" };
    const owner = card.state === "taken" ? (card.takenBy === view.you ? "mine" : "theirs") : undefined;
    return (
      <MemoryTile
        key={card.position}
        look={look}
        size={size}
        card={{ cardId: String(card.position), wordId: "", ...last }}
        index={card.position}
        up={face !== null}
        matched={false}
        miss={false}
        label={cardLabel(card, view.you, name)}
        inactive={!canFlip(card)}
        {...(owner ? { owner, mark: owner === "mine" ? "Bạn" : "Bạn kia" } : {})}
        onPress={() => { if (canFlip(card)) void flip(card.position); }}
      />
    );
  };

  const note = problem && turn - problem.turn <= 1 ? problem.text : null;

  return (
    <View style={styles.screen}>
      <View style={styles.row}>
        <MockButton accessibilityLabel="Thoát trận" onPress={onLeave}><Text style={styles.strong}>✕</Text></MockButton>
        <Text style={[styles.chip, styles.grow]}>{`Còn ${RULES.pairs - takenCards / 2} cặp`}</Text>
        <Text
          style={[styles.chip, styles.time, phase === "turn" && left <= HURRY_SECONDS && styles.hurry]}
          allowFontScaling={false}
          accessibilityLabel={phase === "show" ? "Đồng hồ tạm dừng" : `Còn ${left} giây`}
        >
          {phase === "show" ? "⏸" : `${left}s`}
        </Text>
      </View>
      <View style={[styles.row, styles.scores]} accessible accessibilityLabel={`Số cặp: bạn ${me?.score ?? 0}, ${name} ${other?.score ?? 0}`}>
        <View style={[styles.ring, mine && styles.ringOn]}><Avatar name="Bạn" mine size={36} /></View>
        <Text style={[styles.strong, styles.grow]}>Bạn</Text>
        <Text style={styles.score}>{`${me?.score ?? 0} : ${other?.score ?? 0}`}</Text>
        <Text style={[styles.strong, styles.grow, styles.right]} numberOfLines={1}>{name}</Text>
        <View style={[styles.ring, !mine && styles.ringOn]}><Avatar name={name} mine={false} size={36} /></View>
      </View>
      <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
      <Text style={[styles.chip, styles.turn, mine && styles.mine]}>{status}</Text>
      <View style={styles.stage} onLayout={(event) => setSpace(event.nativeEvent.layout)}>
        <View style={[styles.board, look === "table" && styles.felt, { gap: look === "hive" ? -size.height / 4 + gap : gap }]}>
          {Array.from({ length: ROWS }, (_, r) => (
            <View
              key={r}
              style={[styles.cards, { gap }, look === "hive" && (r % 2 ? { paddingLeft: (size.width + gap) / 2 } : { paddingRight: (size.width + gap) / 2 })]}
            >
              {cards.slice(r * RULES.cols, (r + 1) * RULES.cols).map(tile)}
            </View>
          ))}
        </View>
      </View>
      {note
        ? <Text style={[styles.help, styles.problem]} accessibilityRole="alert">{note}</Text>
        : <Text style={styles.help}>{helpText(mine, name)}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: SIDE, paddingVertical: 8, gap: 8, backgroundColor: game.skySoft },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  grow: { flex: 1 },
  right: { textAlign: "right" },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  chip: { paddingHorizontal: 14, paddingVertical: 8, fontSize: 16, fontWeight: "900", color: game.ink, textAlign: "center", backgroundColor: game.card, borderRadius: 18, overflow: "hidden" },
  time: { minWidth: 64, fontSize: 20, backgroundColor: game.sun },
  hurry: { color: "#ffffff", backgroundColor: game.redDark },
  scores: { padding: 4, backgroundColor: game.card, borderRadius: 28 },
  ring: { borderWidth: 3, borderColor: "transparent", borderRadius: 24 },
  ringOn: { borderColor: game.sunDark },
  score: { fontSize: 26, fontWeight: "900", color: game.ink },
  turn: { alignSelf: "center" },
  mine: { backgroundColor: game.sun },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  board: { alignItems: "center" },
  cards: { flexDirection: "row" },
  felt: { padding: FELT_PAD, backgroundColor: "#1f7a50", borderWidth: 7, borderColor: "#a9713f", borderRadius: 28, margin: -7 },
  help: { padding: 10, fontSize: 14, fontWeight: "800", color: game.ink, textAlign: "center", backgroundColor: game.card, borderRadius: 16, overflow: "hidden" },
  problem: { backgroundColor: game.sunSoft },
});
