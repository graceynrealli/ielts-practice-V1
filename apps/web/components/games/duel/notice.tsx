import type { DuelGame } from "@ielts/shared";
import { Mascot } from "../../practice/mascot";
import { DUEL_INFO } from "./info";
import { AppLink } from "../../app-link";

/** A screen with only a sentence and a way back: loading, errors and rooms that are over. */
type DuelNoticeProps = { game: DuelGame; text: string; mood?: "happy" | "worry"; action?: { label: string; run: () => void }; onBack?: () => void };

export const DuelNotice = ({ game, text, mood = "happy", action, onBack }: DuelNoticeProps) => (
  <div className="gc">
    <div className="gc-column gc-center" role="status">
      <Mascot mood={mood} size={96} />
      <p>{text}</p>
      {action && <button type="button" className="gc-primary" onClick={action.run}>{action.label}</button>}
      {onBack && <button type="button" className="gc-primary" onClick={onBack}>Tạo hoặc vào phòng khác</button>}
      <AppLink className="gcd-back" href={DUEL_INFO[game].exitPath}>Về {DUEL_INFO[game].name}</AppLink>
    </div>
  </div>
);
