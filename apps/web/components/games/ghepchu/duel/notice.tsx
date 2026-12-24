import { Mascot } from "../../../practice/mascot";

/** A screen with only a sentence and a way back: loading, errors and rooms that are over. */
type DuelNoticeProps = { text: string; mood?: "happy" | "worry"; action?: { label: string; run: () => void }; onBack?: () => void };

export const DuelNotice = ({ text, mood = "happy", action, onBack }: DuelNoticeProps) => (
  <div className="gc">
    <div className="gc-column gc-center" role="status">
      <Mascot mood={mood} size={96} />
      <p>{text}</p>
      {action && <button type="button" className="gc-primary" onClick={action.run}>{action.label}</button>}
      {onBack && <button type="button" className="gc-primary" onClick={onBack}>Tạo hoặc vào phòng khác</button>}
      <a className="gcd-back" href="/games/ghepchu">Về Ghép chữ</a>
    </div>
  </div>
);
