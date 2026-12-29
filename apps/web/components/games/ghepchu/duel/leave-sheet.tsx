"use client";

/** Asks before leaving a running match: leaving cannot be undone. */
export const LeaveSheet = ({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) => (
  <div className="gc-veil">
    <div className="gc-sheet" role="dialog" aria-modal="true" aria-label="Rời trận">
      <h2>Rời trận?</h2>
      <p>Rời bây giờ là bạn thua ngay và không được XP.</p>
      <p className="gc-note">Nếu chưa ai nộp từ nào thì trận được huỷ, không ai thua.</p>
      <button type="button" className="gc-primary" autoFocus onClick={onStay}>Chơi tiếp</button>
      <button type="button" className="gcd-danger" onClick={onLeave}>Rời trận</button>
    </div>
  </div>
);
