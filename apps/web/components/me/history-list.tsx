import { DIFFICULTY_LABEL, PASS_SCORE, type HistoryItem } from "@ielts/shared";
import Link from "next/link";
import { Mascot } from "../practice/mascot";

export const HistoryList = ({ items, startHref, openPasses }: { items: readonly HistoryItem[]; startHref: string | null; openPasses?: ReadonlySet<string> }) => {
  if (items.length === 0) {
    return (
      <div className="empty">
        <Mascot mood="happy" size={72} />
        <p>Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên.</p>
        {startHref ? (
          <Link className="btn" href={startHref}>
            Bắt đầu
          </Link>
        ) : null}
      </div>
    );
  }
  return (
    <section className="card me-card">
      <h2>Lịch sử làm bài</h2>
      <ul className="hist-list">
        {items.map((item) => {
          // A pass with nothing to grade has no percentage to show.
          const ungraded = openPasses?.has(item.id) ?? false;
          const passed = ungraded || item.score >= PASS_SCORE;
          const body = (
            <>
              <span className="hist-title">
                {item.title}
                <span className="muted hist-when">
                  {item.difficulty ? `Cấp ${DIFFICULTY_LABEL[item.difficulty]} · ` : ""}
                  {item.when}
                </span>
              </span>
              <span className="hist-score">
                <span className={`ppill ${passed ? "ok" : "no"}`}>{passed ? "Đạt" : "Chưa đạt"}</span>
                {!ungraded && <span>{item.score}%</span>}
                {item.xpAwarded > 0 && (
                  <span className="hist-xp">
                    <span aria-hidden="true">+{item.xpAwarded} XP</span>
                    <span className="sr-only">Nhận thêm {item.xpAwarded} điểm XP</span>
                  </span>
                )}
              </span>
            </>
          );
          return (
            <li key={item.id}>
              {item.href ? (
                <Link className="hrow" href={item.href}>
                  {body}
                </Link>
              ) : (
                <div className="hrow">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
