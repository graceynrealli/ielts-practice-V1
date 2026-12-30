"use client";

// In this order, wherever the package is first imported from.
import "../ghepchu.css";
import "../../duel/duel.css";
import "./play.css";
import { GHEPCHU_DUEL_RULES, GHEPCHU_RULES, type DuelView } from "@ielts/shared";
import { getGhepChuProgress } from "../../../../lib/games/client";
import { defineDuelUi, type DuelOptionsProps } from "../../duel/types";
import { MatchScreen } from "./match-screen";

type Size = (typeof GHEPCHU_DUEL_RULES.sizes)[number];

const SizeOptions = ({ value, onChange }: DuelOptionsProps<Size>) => (
  <>
    <h2>Số từ</h2>
    <div className="gcd-row" role="group" aria-label="Số từ mỗi trận">
      {GHEPCHU_DUEL_RULES.sizes.map((size) => (
        <button key={size} type="button" className="gcd-chip" aria-pressed={value === size} onClick={() => onChange(size)}>{size}</button>
      ))}
    </div>
  </>
);

/** Đấu Ghép chữ: its screens in the duel frame. */
export const ghepChuDuelUi = defineDuelUi<DuelView, Size>({
  title: "Đấu Ghép chữ",
  tagline: "2 người, cùng từ, cùng lúc",
  loadTopics: async () => (await getGhepChuProgress()).topics.filter((t) => t.total >= GHEPCHU_RULES.minWords).map((t) => t.key),
  Options: SizeOptions,
  defaultOptions: GHEPCHU_DUEL_RULES.sizes[0],
  // No `game`: this is the body a server of before reads as Ghép chữ.
  createInput: (topic, size) => (topic ? { size, topic } : { size }),
  settingsSummary: (view, topicName) => `${topicName} · ${view.settings.size} từ · ${GHEPCHU_DUEL_RULES.roundMs / 1000} giây mỗi từ`,
  rulesText: "Mỗi từ nộp 1 lần. Đúng được 1 điểm. Bằng điểm thì ai nhanh hơn thắng.",
  leaveWarning: "Nếu chưa ai nộp từ nào thì trận được huỷ, không ai thua.",
  Match: MatchScreen,
});
