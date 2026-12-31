/** How the last result was saved; `xp` is what the server gave. */
export type Save = { status: "saving" } | { status: "saved"; xp: number } | { status: "signed-out" } | { status: "failed" } | { status: "stale" };

export const SaveLine = ({ save, onRetry }: { save: Save; onRetry: () => void }) => (
  <p role="status">
    {save.status === "saving" ? "Đang lưu…" : null}
    {save.status === "saved" ? (save.xp > 0 ? `+${save.xp} XP` : "Đã lưu. Phần này đã nhận XP trước đó.") : null}
    {save.status === "signed-out" ? "Đăng nhập để lưu tiến độ và nhận XP." : null}
    {save.status === "stale" ? <>Bài này vừa được cập nhật nên chưa lưu được. <button type="button" className="chip" onClick={() => window.location.reload()}>Tải lại trang</button></> : null}
    {save.status === "failed" ? <>Chưa lưu được. <button type="button" className="chip" onClick={onRetry}>Thử lại</button></> : null}
  </p>
);
