"use client";

import type { Permission } from "@ielts/shared";
import { Fragment, useCallback, useEffect, useState } from "react";
import { adminApi, Conflict, type AdminRole } from "../../lib/admin-api";
import { useCan } from "./admin-shell";
import { PageHeader } from "./page-header";

export const PERMISSION_LABEL: Record<Permission, string> = {
  "lesson.read_draft": "Xem bản nháp",
  "lesson.edit": "Sửa bài",
  "lesson.submit": "Gửi duyệt",
  "lesson.publish": "Xuất bản",
  "lesson.archive": "Lưu trữ bài",
  "vocab.read": "Xem từ vựng",
  "vocab.edit": "Sửa từ vựng",
  "vocab.publish": "Xuất bản từ vựng",
  "xp.manage": "Quản lý điểm XP",
  "game.manage": "Quản lý game",
  "program.manage": "Quản lý khoá học và trình độ",
  "user.manage": "Quản lý người dùng",
  "role.manage": "Quản lý vai trò",
  "audit.read": "Xem nhật ký",
  "stats.read": "Xem tổng quan",
};

export const PERMISSION_GROUPS: readonly { label: string; permissions: readonly Permission[] }[] = [
  { label: "Bài học", permissions: ["lesson.read_draft", "lesson.edit", "lesson.submit", "lesson.publish", "lesson.archive"] },
  { label: "Từ vựng", permissions: ["vocab.read", "vocab.edit", "vocab.publish"] },
  { label: "Khoá học", permissions: ["program.manage"] },
  { label: "Game & thưởng", permissions: ["xp.manage", "game.manage"] },
  { label: "Hệ thống", permissions: ["user.manage", "role.manage", "audit.read", "stats.read"] },
];

const sameSet = (a: readonly Permission[], b: readonly Permission[]): boolean => a.length === b.length && a.every((p) => b.includes(p));
/** A 403 that says why carries `reason`; a 409 says it in its message. */
const errorText = (error: unknown): string => {
  if (typeof error === "object" && error !== null && "reason" in error && typeof error.reason === "string") return error.reason;
  return error instanceof Conflict ? error.message : "Không lưu được. Thử lại.";
};

export const Roles = () => {
  const canManage = useCan("role.manage");
  const [roles, setRoles] = useState<AdminRole[] | null>(null);
  const [failed, setFailed] = useState(false);
  /** Unsaved permissions by role id. */
  const [draft, setDraft] = useState<Record<string, Permission[]>>({});
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRoles(await adminApi.roles());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    if (canManage) void load();
  }, [canManage, load]);

  if (!canManage) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  if (failed) {
    return (
      <div className="empty">
        <p>Không tải được vai trò.</p>
        <button type="button" className="btn btn-secondary" onClick={() => void load()}>Thử lại</button>
      </div>
    );
  }
  if (!roles) return <p className="empty">Đang tải…</p>;

  const granted = (role: AdminRole) => draft[role.id] ?? role.permissions;
  const changed = roles.filter((role) => !sameSet(granted(role), role.permissions));

  const toggle = (role: AdminRole, permission: Permission) => {
    const current = granted(role);
    setDraft({ ...draft, [role.id]: current.includes(permission) ? current.filter((p) => p !== permission) : [...current, permission] });
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage(errorText(error));
    }
    await load();
    setBusy(false);
  };

  // One request per role; a role that was saved leaves the draft, so a failure keeps only what is unsaved.
  const save = () =>
    run(async () => {
      for (const role of changed) {
        await adminApi.updateRole(role.id, role.name, granted(role));
        setDraft((current) => Object.fromEntries(Object.entries(current).filter(([id]) => id !== role.id)));
      }
    });

  const create = () =>
    run(async () => {
      await adminApi.createRole(newName.trim(), []);
      setNewName("");
    });

  return (
    <div>
      <PageHeader route="/admin/roles" title="Vai trò & quyền" purpose="Mỗi cột là một vai trò, mỗi dòng là một việc được làm." />
      <form className="adm-filters" onSubmit={(e) => { e.preventDefault(); if (newName.trim() !== "") void create(); }}>
        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Tên vai trò mới" aria-label="Tên vai trò mới" />
        <button type="submit" className="btn btn-secondary" disabled={busy || newName.trim() === ""}>+ Tạo vai trò</button>
      </form>
      <div className="table-scroll">
        <table className="adm-table adm-matrix">
          <thead>
            <tr>
              <th>Được làm gì</th>
              {roles.map((role) => <th key={role.id} className="adm-center">{role.key === "admin" ? `${role.name} (khoá)` : role.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_GROUPS.map((group) => (
              <Fragment key={group.label}>
                <tr className="adm-matrix-group"><th colSpan={roles.length + 1} scope="colgroup">{group.label}</th></tr>
                {group.permissions.map((permission) => (
                  <tr key={permission}>
                    <th scope="row">{PERMISSION_LABEL[permission]}</th>
                    {roles.map((role) => (
                      <td key={role.id} className="adm-center">
                        <input type="checkbox" aria-label={`${role.name}: ${PERMISSION_LABEL[permission]}`} checked={granted(role).includes(permission)}
                          disabled={busy || role.key === "admin"} onChange={() => toggle(role, permission)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">Vai trò Quản trị luôn đủ mọi quyền.</p>
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      {changed.length > 0 ? (
        <div className="adm-savebar">
          <span>Đã đổi quyền của {changed.map((r) => r.name).join(", ")}</span>
          <div className="adm-actions">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setDraft({})}>Huỷ</button>
            <button type="button" className="btn" disabled={busy} onClick={() => void save()}>Lưu quyền</button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
