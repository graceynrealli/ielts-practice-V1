import { PASS_SCORE, type HistoryItem } from "@ielts/shared";
import Link from "next/link";
import { Mascot } from "../practice/mascot";

export const HistoryList = ({ items, startHref }: { items: readonly HistoryItem[]; startHref: string | null }) => {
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
          const passed = item.score >= PASS_SCORE;
          const body = (
            <>
              <span className="hist-title">
                {item.title}
                <span className="muted hist-when">{item.when}</span>
              </span>
              <span className="hist-score">
                <span className={`ppill ${passed ? "ok" : "no"}`}>{passed ? "Đạt" : "Chưa đạt"}</span>
                <span>{item.score}%</span>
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
