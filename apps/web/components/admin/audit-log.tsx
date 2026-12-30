"use client";

import { useEffect, useState } from "react";
import { describeStyleDetail } from "../../lib/game-config-detail";
import { describeGameXpDetail } from "../../lib/game-xp-form";
import { describeXpDetail } from "../../lib/xp-form";
import { adminApi, type AuditEntry } from "../../lib/admin-api";

const ACTION_LABEL: Record<string, string> = {
  "lesson.create": "Tạo bài", "lesson.draft": "Tạo bản nháp", "lesson.save": "Lưu bản nháp", "lesson.submit": "Gửi duyệt",
  "lesson.publish": "Xuất bản", "lesson.rollback": "Quay lại bản cũ", "lesson.archive": "Lưu trữ bài", "lesson.export": "Tải bài", "lesson.import": "Nhập bài",
  "vocab.create": "Thêm từ", "vocab.update": "Sửa từ", "vocab.submit": "Gửi duyệt từ", "vocab.publish": "Xuất bản từ",
  "vocab.hide": "Ẩn từ", "vocab.review": "Rà từ",
  "xp.config.update": "Sửa điểm XP",
  "game.config.update": "Đổi kiểu màn game",
  "game_xp.config.update": "Sửa XP trò chơi",
  "role.create": "Tạo vai trò", "role.update": "Sửa vai trò", "user.roles": "Đổi vai trò người dùng",
};

export const AuditLog = () => {
  const [items, setItems] = useState<AuditEntry[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    adminApi.audit().then((page) => { setItems(page.items); setNext(page.nextCursor); }).catch(() => setFailed(true));
  }, []);

  const more = async () => {
    if (!next) return;
    const page = await adminApi.audit(next);
    setItems((cur) => [...(cur ?? []), ...page.items]);
    setNext(page.nextCursor);
  };

  if (failed) return <p className="empty">Không tải được nhật ký.</p>;
  if (!items) return <p className="empty">Đang tải…</p>;
  return (
    <div>
      <h1>Nhật ký</h1>
      {items.length === 0 ? <p className="empty">Chưa có thao tác nào.</p> : (
        <ul className="adm-log">
          {items.map((a) => {
            const detail = describeStyleDetail(a.detail) ?? describeGameXpDetail(a.detail) ?? describeXpDetail(a.detail);
            return (
            <li key={a.id}>
              <time dateTime={a.createdAt}>{new Date(a.createdAt).toLocaleString("vi-VN")}</time>
              <span>{ACTION_LABEL[a.action] ?? a.action}</span>
              <code>{a.entityId}</code>
              {detail && detail.length > 0 && (
                <ul className="adm-log-detail" aria-label="Giá trị cũ và mới">
                  {detail.map((line) => <li key={line}>{line}</li>)}
                </ul>
              )}
            </li>
            );
          })}
        </ul>
      )}
      {next && <button type="button" className="btn btn-secondary" onClick={() => void more()}>Xem thêm</button>}
    </div>
  );
};
