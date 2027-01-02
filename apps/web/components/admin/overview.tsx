"use client";

import { OVERVIEW_RANGES, type Overview as OverviewData, type OverviewExerciseType, type OverviewQuery } from "@ielts/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { firstAllowedHref, useCan, usePermissions } from "./admin-shell";
import { LoadFailed, useLoad } from "./load-state";
import { PageHeader } from "./page-header";

const RANGE_LABEL: Record<OverviewQuery["range"], string> = { "7d": "7 ngày", "30d": "30 ngày", all: "Tất cả" };
const LEVEL_LABEL = { easy: "Dễ", medium: "Vừa", hard: "Khó" } as const;
const TYPE_LABEL: Record<OverviewExerciseType, string> = {
  choice: "Chọn đáp án", fill: "Điền từ", fix: "Sửa lỗi", order: "Sắp xếp câu", tap: "Chạm vào từ", translate: "Dịch", open: "Tự luận",
};

const percent = (ratio: number): string => `${Math.round(ratio * 100)}%`;
const lastSeen = (iso: string | null): string => (iso ? new Date(iso).toLocaleDateString("vi-VN") : "Chưa học");

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="adm-ov-stat">
    <small>{label}</small>
    <strong>{value}</strong>
  </div>
);

const Empty = ({ children }: { children: string }) => <p className="muted">{children}</p>;

const Daily = ({ daily }: { daily: OverviewData["learning"]["daily"] }) => {
  const max = Math.max(1, ...daily.map((d) => d.attempts));
  return (
    <figure className="adm-ov-panel">
      <figcaption>Số lần làm mỗi ngày</figcaption>
      <ol className="adm-ov-bars" aria-label="Số lần làm mỗi ngày">
        {daily.map((d) => (
          <li key={d.day} title={`${d.day}: ${d.attempts} lần`} aria-label={`${d.day}: ${d.attempts} lần`}>
            <i className={d.attempts === 0 ? "zero" : ""} style={{ height: `${Math.max(4, (d.attempts / max) * 100)}%` }} />
          </li>
        ))}
      </ol>
    </figure>
  );
};

const Learning = ({ data }: { data: OverviewData["learning"] }) => (
  <section aria-labelledby="ov-learning">
    <h2 id="ov-learning">Học tập</h2>
    <div className="adm-ov-stats">
      <Stat label="Lần làm bài" value={data.attempts} />
      <Stat label="Bài xong" value={data.lessonsPassed} />
      <Stat label="XP" value={data.xp} />
      <Stat label="Ngày đã học" value={data.activeDays} />
      <Stat label="Chuỗi hiện tại" value={`${data.currentStreak} ngày`} />
    </div>
    <div className="adm-ov-two">
      <Daily daily={data.daily} />
      <div className="adm-ov-panel">
        <h3>Bài xong theo cấp độ</h3>
        <table className="adm-table">
          <thead><tr><th>Cấp</th><th>Bài</th></tr></thead>
          <tbody>{data.byLevel.map((l) => <tr key={l.difficulty}><td>{LEVEL_LABEL[l.difficulty]}</td><td>{l.passed}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  </section>
);

const Weak = ({ data }: { data: OverviewData["weak"] }) => (
  <section aria-labelledby="ov-weak">
    <h2 id="ov-weak">Điểm yếu</h2>
    <div className="adm-ov-two">
      <div className="adm-ov-panel">
        <h3>Bài sai nhiều nhất</h3>
        {data.lessons.length === 0 ? (
          <Empty>{`Chưa có bài nào đủ ${data.minAttempts} lần làm để xếp hạng.`}</Empty>
        ) : (
          <table className="adm-table">
            <thead><tr><th>Bài</th><th>Lần</th><th>Sai</th></tr></thead>
            <tbody>
              {data.lessons.map((l) => (
                <tr key={l.lessonId}>
                  <td><Link href={`/admin/lessons/${encodeURIComponent(l.lessonId)}`}>{l.title}</Link></td>
                  <td>{l.attempts}</td>
                  <td>{percent(l.wrongRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted">Chỉ xếp bài có từ {data.minAttempts} lần làm, tính từ lần xuất bản gần nhất.</p>
      </div>
      <div className="adm-ov-panel">
        <h3>Dạng câu sai nhiều nhất</h3>
        {data.exerciseTypes.length === 0 ? (
          <Empty>Chưa có câu sai nào.</Empty>
        ) : (
          <table className="adm-table">
            <thead><tr><th>Dạng</th><th>Câu</th><th>Sai</th></tr></thead>
            <tbody>{data.exerciseTypes.map((t) => <tr key={t.type}><td>{TYPE_LABEL[t.type]}</td><td>{t.answered}</td><td>{percent(t.wrong / t.answered)}</td></tr>)}</tbody>
          </table>
        )}
        <p className="muted">Câu tự luận và dịch tự chấm không tính. Từ vựng và game chưa lưu câu sai.</p>
      </div>
    </div>
  </section>
);

const Content = ({ data }: { data: OverviewData["content"] }) => (
  <section aria-labelledby="ov-content">
    <h2 id="ov-content">Nội dung</h2>
    <div className="adm-ov-stats">
      <Stat label="Bài đã đăng" value={data.lessons.published} />
      <Stat label="Nháp" value={data.lessons.draft} />
      <Stat label="Chờ duyệt" value={data.lessons.inReview} />
      <Stat label="Từ đã đăng" value={data.vocab.published} />
      <Stat label="Từ nháp" value={data.vocab.draft} />
    </div>
    <div className="adm-ov-panel">
      <h3>Trình độ còn trống</h3>
      {data.coverage.length === 0 ? (
        <Empty>Chưa có khoá học nào có thang trình độ.</Empty>
      ) : (
        <div className="table-scroll">
          {data.coverage.map((program) => (
            <table key={program.programId} className="adm-table">
              <caption>{program.programName}</caption>
              <thead><tr>{program.levels.map((l) => <th key={l.code}>{l.code}</th>)}</tr></thead>
              <tbody><tr>{program.levels.map((l) => <td key={l.code} className={l.lessons === 0 ? "adm-ov-gap" : "adm-ov-ok"}>{l.lessons}</td>)}</tr></tbody>
            </table>
          ))}
        </div>
      )}
      <p className="muted">Ô vàng là chưa có bài đã đăng.</p>
    </div>
  </section>
);

const Learners = ({ learners, selected, onPick }: { learners: OverviewData["learners"]; selected: string | undefined; onPick: (userId: string) => void }) => (
  <section aria-labelledby="ov-learners">
    <h2 id="ov-learners">Người học</h2>
    <div className="adm-ov-panel table-scroll">
      <table className="adm-table">
        <thead><tr><th>Tên</th><th>XP</th><th>Chuỗi</th><th>Bài xong</th><th>Học gần nhất</th><th><span className="sr-only">Xem</span></th></tr></thead>
        <tbody>
          {learners.map((l) => (
            <tr key={l.userId} aria-selected={l.userId === selected}>
              <td>{l.name}{l.isAdmin ? <span className="adm-ov-tag">quản trị</span> : null}</td>
              <td>{l.xp}</td>
              <td>{l.currentStreak} ngày</td>
              <td>{l.lessonsPassed}</td>
              <td>{lastSeen(l.lastActiveAt)}</td>
              <td><button type="button" className="btn btn-secondary" onClick={() => onPick(l.userId)} aria-label={`Xem ${l.name}`}>Xem</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Chỉ hiện tên, không hiện email.</p>
    </div>
  </section>
);

const OverviewBody = () => {
  const [range, setRange] = useState<OverviewQuery["range"]>("7d");
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const load = useCallback(() => adminApi.overview({ range, ...(userId ? { userId } : {}) }), [range, userId]);
  const { data, failed, reload } = useLoad(load);

  return (
    <div className="adm-ov">
      <PageHeader route="/admin" title="Tổng quan" purpose="Số liệu học tập, điểm yếu và nội dung. Giờ Việt Nam." />
      <div className="adm-ov-controls">
        <div role="group" aria-label="Khoảng thời gian" className="adm-ov-seg">
          {OVERVIEW_RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={r === range} onClick={() => setRange(r)}>{RANGE_LABEL[r]}</button>
          ))}
        </div>
        <label className="adm-ov-pick">
          Người học
          <select value={userId ?? ""} onChange={(e) => setUserId(e.target.value === "" ? undefined : e.target.value)}>
            <option value="">{`Tất cả (${data?.learners.length ?? 0} người)`}</option>
            {data?.learners.map((l) => <option key={l.userId} value={l.userId}>{l.name}</option>)}
          </select>
        </label>
      </div>
      {failed && !data ? <LoadFailed what="số liệu tổng quan" onRetry={() => void reload()} /> : null}
      {!data && !failed ? <p className="empty">Đang tải…</p> : null}
      {data ? (
        <>
          <Learners learners={data.learners} selected={userId} onPick={setUserId} />
          <Learning data={data.learning} />
          <Weak data={data.weak} />
          <Content data={data.content} />
        </>
      ) : null}
    </div>
  );
};

/** `/admin`: numbers on learning, weak spots and content, for everyone or one learner (FEAT-039). Without `stats.read` it sends the person to their first page and asks for nothing. */
export const Overview = () => {
  const allowed = useCan("stats.read");
  const granted = usePermissions();
  const router = useRouter();
  useEffect(() => {
    if (!allowed) router.replace(firstAllowedHref(granted) ?? "/admin/courses");
  }, [allowed, granted, router]);
  return allowed ? <OverviewBody /> : null;
};
