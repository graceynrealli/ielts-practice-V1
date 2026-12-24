import { Mascot } from "../../../practice/mascot";

/** A screen with only a sentence and a way back: loading, errors and rooms that are over. */
export const DuelNotice = ({ text, mood = "happy", onBack }: { text: string; mood?: "happy" | "worry"; onBack?: () => void }) => (
  <div className="gc">
    <div className="gc-column gc-center" role="status">
      <Mascot mood={mood} size={96} />
      <p>{text}</p>
      {onBack && <button type="button" className="gc-primary" onClick={onBack}>Tạo hoặc vào phòng khác</button>}
      <a className="gcd-back" href="/games/ghepchu">Về Ghép chữ</a>
    </div>
  </div>
);
