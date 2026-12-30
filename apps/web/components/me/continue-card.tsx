import type { ContinueItem } from "@ielts/shared";
import Link from "next/link";
import { TRACK_LABELS } from "../../lib/tracks";
import { ChevronRightIcon } from "../icons";
import { Mascot } from "../practice/mascot";

const describe = (item: ContinueItem) =>
  item.kind === "path"
    ? { where: `${TRACK_LABELS[item.track]} ${item.level}`, title: item.lesson.title, href: `/lessons/${item.lesson.slug}` }
    : {
        where: `Từ vựng ${item.deck.level}`,
        title: `Bài ${item.lesson.order} · xong ${item.done}/${item.total} bài`,
        href: `/course/lessons/${item.lesson.id}`,
      };

/** "Học tiếp": the latest place with its button, and at most one more as a row. No item: all finished. */
export const ContinueCard = ({ items }: { items: readonly ContinueItem[] }) => {
  const [first, second] = items;
  if (!first) {
    return (
      <section className="card hero-card" aria-label="Học tiếp">
        <Mascot mood="cheer" size={56} />
        <p>Bạn đã học hết các bài hiện có!</p>
      </section>
    );
  }
  const main = describe(first);
  const started = first.kind === "vocab" || first.started;
  const other = second ? describe(second) : null;
  return (
    <section className="card me-continue" aria-label="Học tiếp">
      <div>
        <div className="me-eyebrow">{`${started ? "Vừa học" : "Bài đầu tiên"} · ${main.where}`}</div>
        <b>{main.title}</b>
      </div>
      <Link className="btn btn-sun btn-block" href={main.href}>
        {started ? "Học tiếp" : "Bắt đầu học"}
      </Link>
      {other ? (
        <Link className="me-also" href={other.href}>
          <span className="me-also-text">
            <span className="me-eyebrow">{`Cũng đang học · ${other.where}`}</span>
            <b>{other.title}</b>
          </span>
          <span className="me-chev" aria-hidden="true"><ChevronRightIcon /></span>
        </Link>
      ) : null}
    </section>
  );
};
