import Link from "next/link";
import type { HistoryItem } from "../../lib/me-data";

export const HistoryList = ({ items, startHref }: { items: readonly HistoryItem[]; startHref: string | null }) => {
  if (items.length === 0) {
    return (
      <div className="empty">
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
    <div className="me-card">
      <h2>Lịch sử làm bài</h2>
      <ul className="lessons">
        {items.map((item) => {
          const body = (
            <>
              <span className="lesson-title">
                {item.title}
                <br />
                <span className="muted">{item.when}</span>
              </span>
              <span className="badge">{item.score}%</span>
            </>
          );
          return (
            <li key={item.id}>
              {item.href ? (
                <Link className="lesson-row" href={item.href}>
                  {body}
                </Link>
              ) : (
                <div className="lesson-row">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
