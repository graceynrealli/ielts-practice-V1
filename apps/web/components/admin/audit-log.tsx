"use client";

import Link from "next/link";
import { describeStyleDetail } from "../../lib/game-config-detail";
import { describeGameXpDetail } from "../../lib/game-xp-form";
import { describeXpDetail } from "../../lib/xp-form";
import { adminApi, type AuditEntry } from "../../lib/admin-api";
import { NoMatch, Pager, SelectFilter, useLastPage, useListParams, useServerList } from "./list-controls";
import { PageHeader } from "./page-header";

export const ACTION_LABEL: Record<string, string> = {
  "lesson.create": "Tạo bài", "lesson.draft": "Tạo bản nháp", "lesson.save": "Lưu bản nháp", "lesson.submit": "Gửi duyệt",
  "lesson.publish": "Xuất bản", "lesson.rollback": "Quay lại bản cũ", "lesson.archive": "Lưu trữ bài", "lesson.export": "Tải bài", "lesson.import": "Nhập bài",
  "vocab.create": "Thêm từ", "vocab.update": "Sửa từ", "vocab.submit": "Gửi duyệt từ", "vocab.publish": "Xuất bản từ",
  "vocab.hide": "Ẩn từ", "vocab.review": "Rà từ",
  "course.import": "Nhập bộ từ", "course.publish": "Xuất bản bài từ vựng", "course.hide": "Ẩn bài từ vựng", "course.submit": "Gửi duyệt bài từ vựng", "topic.save": "Sửa chủ đề từ",
  "xp.config.update": "Sửa điểm XP",
  "game.config.update": "Đổi kiểu màn game",
  "game_xp.config.update": "Sửa XP trò chơi",
  "program.create": "Tạo khoá học", "program.update": "Sửa khoá học", "program.delete": "Xoá khoá học", "program.groups": "Sửa nhóm trong khoá",
  "program.order": "Đổi thứ tự bài", "program.placements": "Đổi chỗ xếp bài",
  "level_scale.create": "Tạo thang trình độ", "level_scale.update": "Sửa thang trình độ",
  "role.create": "Tạo vai trò", "role.update": "Sửa vai trò", "user.roles": "Đổi vai trò người dùng",
};

/** Prefixes of the action codes; "game" covers both game settings and game XP. */
const KINDS = [
  ["lesson.", "Bài học"], ["vocab.", "Kho từ"], ["course.", "Bộ thẻ từ"], ["program.", "Khoá học"], ["level_scale.", "Trình độ"], ["topic.", "Chủ đề từ"], ["user.", "Người dùng"],
  ["role.", "Vai trò"], ["xp.", "Điểm XP"], ["game", "Game"],
] as const;

const FILTERS = { action: "", q: "", from: "", to: "" };

/** The screen where the changed thing lives, when it has one. */
const entityHref = ({ entity, action, entityId }: AuditEntry): string | null => {
  const id = encodeURIComponent(entityId);
  if (entity === "lesson") return `/admin/lessons/${id}`;
  if (entity === "vocab") return `/admin/vocab/${id}`;
  if (entity === "course") return action === "course.import" ? "/admin/course/decks" : `/admin/course/lessons/${id}`;
  if (entity === "program") return action === "program.delete" ? "/admin/courses" : `/admin/courses/${id}`;
  if (entity === "level_scale") return "/admin/config/levels";
  if (entity === "cards") return `/admin/course/lessons/${id}`;
  if (entity === "role") return "/admin/roles";
  if (entity === "user") return "/admin/people";
  if (entity === "xp_config") return "/admin/xp/lessons";
  if (entity === "game_xp_config") return "/admin/xp/games";
  if (entity === "game_config") return "/admin/games";
  return null;
};

const Row = ({ entry }: { entry: AuditEntry }) => {
  const detail = describeStyleDetail(entry.detail) ?? describeGameXpDetail(entry.detail) ?? describeXpDetail(entry.detail);
  const href = entityHref(entry);
  return (
    <tr>
      <td><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString("vi-VN")}</time></td>
      <td>{entry.actorName ?? <span className="muted">Không rõ</span>}</td>
      <td>{ACTION_LABEL[entry.action] ?? entry.action}</td>
      <td>{href ? <Link href={href}>{entry.entityId}</Link> : <code>{entry.entityId}</code>}</td>
      <td>
        {detail && detail.length > 0 ? (
          <ul className="adm-log-detail" aria-label="Giá trị cũ và mới">
            {detail.map((line) => <li key={line}>{line}</li>)}
          </ul>
        ) : null}
      </td>
    </tr>
  );
};

export const AuditLog = () => {
  const params = useListParams(FILTERS);
  const { action, q, from, to } = params.values;
  const list = useServerList(params.ready, q, JSON.stringify([params.values, params.page]), () => adminApi.audit({ ...params.values, page: params.page }));
  useLastPage(list.data, params.page, params.setPage);

  return (
    <div>
      <PageHeader route="/admin/audit" title="Nhật ký" purpose="Ai đã đổi gì, lúc nào." />
      <div className="adm-filters">
        <SelectFilter label="Loại việc" all="Mọi loại việc" value={action} options={KINDS} onChange={(value) => params.set({ action: value })} />
        <input type="search" value={q} maxLength={80} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo mã đối tượng…" aria-label="Tìm theo mã đối tượng" />
        <label className="adm-date">Từ <input type="date" aria-label="Từ ngày" max="9999-12-31" value={from} onChange={(e) => params.set({ from: e.target.value })} /></label>
        <label className="adm-date">Đến <input type="date" aria-label="Đến ngày" max="9999-12-31" value={to} onChange={(e) => params.set({ to: e.target.value })} /></label>
      </div>
      {list.failed ? (
        <div className="empty">
          <p>Không tải được nhật ký.</p>
          <button type="button" className="btn btn-secondary" onClick={list.reload}>Thử lại</button>
        </div>
      ) : list.data === null || (list.data.total === 0 && list.stale) ? (
        <p className="empty">Đang tải…</p>
      ) : list.data.total === 0 ? (
        params.filtered ? <NoMatch onClear={params.reset}>Không có thao tác khớp.</NoMatch> : <p className="empty">Chưa có thao tác nào.</p>
      ) : (
        <>
          <div className="table-scroll">
            <table className="adm-table">
              <thead><tr><th>Lúc</th><th>Người làm</th><th>Việc</th><th>Đối tượng</th><th>Thay đổi</th></tr></thead>
              <tbody>{list.data.items.map((entry) => <Row key={entry.id} entry={entry} />)}</tbody>
            </table>
          </div>
          <Pager page={list.data.page} total={list.data.total} pageSize={list.data.pageSize} noun="thao tác" onPage={params.setPage} />
        </>
      )}
    </div>
  );
};
