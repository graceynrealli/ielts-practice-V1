"use client";

import { ALL_PERMISSIONS, type Permission } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { adminApi, Conflict, type AdminRole, type AdminUser } from "../../lib/admin-api";
import { useCan } from "./admin-shell";

export const PERMISSION_LABEL: Record<Permission, string> = {
  "lesson.read_draft": "Xem bản nháp",
  "lesson.edit": "Sửa bài",
  "lesson.submit": "Gửi duyệt",
  "lesson.publish": "Xuất bản",
  "lesson.archive": "Lưu trữ bài",
  "user.manage": "Quản lý người dùng",
  "role.manage": "Quản lý vai trò",
  "audit.read": "Xem nhật ký",
  "xp.manage": "Quản lý điểm XP",
  "game.manage": "Quản lý game",
  "vocab.read": "Xem từ vựng",
  "vocab.edit": "Sửa từ vựng",
  "vocab.publish": "Xuất bản từ vựng",
};

const toggle = <T,>(list: readonly T[], value: T): T[] => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

const errorText = (error: unknown): string => (error instanceof Conflict ? error.message : "Không lưu được. Thử lại.");

const RoleMatrix = ({ roles, onChanged }: { roles: AdminRole[]; onChanged: () => void }) => {
  const canManage = useCan("role.manage");
  const [newName, setNewName] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setMessage(null);
    try {
      await action();
      onChanged();
    } catch (error) {
      setMessage(errorText(error));
    }
  };

  return (
    <section className="adm-card">
      <h2>Vai trò và quyền</h2>
      <div className="table-scroll">
        <table className="adm-table">
          <thead>
            <tr><th>Vai trò</th>{ALL_PERMISSIONS.map((p) => <th key={p}>{PERMISSION_LABEL[p]}</th>)}</tr>
          </thead>
          <tbody>
            {roles.map((role) => {
              const locked = role.key === "admin";
              return (
                <tr key={role.id}>
                  <th scope="row">{role.name}</th>
                  {ALL_PERMISSIONS.map((p) => (
                    <td key={p} className="adm-center">
                      <input
                        type="checkbox"
                        checked={role.permissions.includes(p)}
                        disabled={!canManage || locked}
                        aria-label={`${role.name}: ${PERMISSION_LABEL[p]}`}
                        onChange={() => void run(() => adminApi.updateRole(role.id, role.name, toggle(role.permissions, p)))}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">Vai trò Quản trị luôn đủ mọi quyền. Quyền Xuất bản được gán riêng cho từng vai trò.</p>
      {canManage && (
        <form
          className="adm-inline"
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim() === "") return;
            void run(async () => {
              await adminApi.createRole(newName.trim(), []);
              setNewName("");
            });
          }}
        >
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Tên vai trò mới" aria-label="Tên vai trò mới" />
          <button type="submit" className="btn btn-secondary btn-small">+ Tạo vai trò</button>
        </form>
      )}
      {message && <p role="alert" className="adm-error">{message}</p>}
    </section>
  );
};

const UserList = ({ users, roles, onChanged }: { users: AdminUser[]; roles: AdminRole[]; onChanged: () => void }) => {
  const [message, setMessage] = useState<string | null>(null);

  const change = async (user: AdminUser, roleId: string) => {
    setMessage(null);
    try {
      await adminApi.setUserRoles(user.id, toggle(user.roleIds, roleId));
      onChanged();
    } catch (error) {
      setMessage(errorText(error));
    }
  };

  return (
    <section className="adm-card">
      <h2>Người dùng</h2>
      {users.length === 0 ? <p className="empty">Chưa có người dùng nào.</p> : (
        <div className="table-scroll">
          <table className="adm-table">
            <thead><tr><th>Tên</th><th>Email</th><th>Vai trò</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <div className="adm-roles">
                      {roles.map((role) => (
                        <label key={role.id} className="adm-check">
                          <input type="checkbox" checked={user.roleIds.includes(role.id)} onChange={() => void change(user, role.id)} />
                          {role.name}
                        </label>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {message && <p role="alert" className="adm-error">{message}</p>}
    </section>
  );
};

export const People = () => {
  const canRoles = useCan("role.manage");
  const [data, setData] = useState<{ users: AdminUser[]; roles: AdminRole[] } | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    Promise.all([adminApi.users(), adminApi.roles().catch(() => [] as AdminRole[])])
      .then(([users, roles]) => setData({ users, roles }))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (failed) return <p className="empty">Không tải được danh sách. Bạn có quyền quản lý người dùng chưa?</p>;
  if (!data) return <p className="empty">Đang tải…</p>;
  return (
    <div>
      <h1>Người dùng và quyền</h1>
      {canRoles && <RoleMatrix roles={data.roles} onChanged={load} />}
      <UserList users={data.users} roles={data.roles} onChanged={load} />
    </div>
  );
};
