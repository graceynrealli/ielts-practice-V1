import { GHEPCHU_RULES as R } from "@ielts/shared";

type HintSheetProps = {
  hints: number;
  giftAvailable?: boolean;
  onGift?: () => void;
  onClose: () => void;
};

const WAYS: readonly (readonly [string, number])[] = [
  [`Đúng ngay ${R.streakEvery} từ liên tiếp`, R.streakBonus],
  ["Xong ván, tự ghép được một nửa", R.finishBonus],
  ["Đạt 3 sao", R.perfectBonus],
  [`Ôn đúng từ ${R.reviewMinWords} từ cần ôn (mỗi ván một lần)`, R.reviewBonus],
  ["Quà mỗi ngày", R.giftBonus],
];

/** How many hints are left and how to get more. */
export const HintSheet = ({ hints, giftAvailable, onGift, onClose }: HintSheetProps) => (
  <div className="gc-veil">
    <div className="gc-sheet" role="dialog" aria-modal="true" aria-label="Kho gợi ý">
      <h2>💡 Bạn có {hints}/{R.hintCap} gợi ý</h2>
      <p className="gc-note">Mỗi gợi ý mở 1 chữ. Mỗi từ dùng tối đa {R.hintPerWord} lần và chữ cuối bạn luôn tự ghép.</p>
      <h2>Lấy thêm</h2>
      {WAYS.map(([text, value]) => (
        <p key={text} className="gc-way"><span>{text}</span><b>+{value}</b></p>
      ))}
      <p className="gc-note">Hết gợi ý vẫn chơi tiếp được: nghe và câu ví dụ luôn miễn phí, sai {R.revealAfterWrong} lần thì xem được đáp án.</p>
      {giftAvailable && onGift && <button type="button" className="gc-primary" onClick={onGift}>Nhận quà hôm nay +{R.giftBonus} 💡</button>}
      <button type="button" autoFocus onClick={onClose}>Đóng</button>
    </div>
  </div>
);
