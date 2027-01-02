"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi, type AdminRole, type AdminUser } from "../../lib/admin-api";
import { useCan } from "./admin-shell";
import { NoMatch, Pager, SelectFilter, useLastPage, useListParams, useServerList } from "./list-controls";
import { errorText } from "./load-state";
import { PageHeader } from "./page-header";

const FILTERS = { q: "", role: "" };

type RolePanelProps = { user: AdminUser; roles: AdminRole[]; onClose: () => void; onSaved: () => void };

/** Changes one person's roles; nothing is sent before "Lưu". */
const RolePanel = ({ user, roles, onClose, onSaved }: RolePanelProps) => {
  // Reading the role list and the roles screen need `role.manage`; changing someone's roles needs `user.manage`.
  const canSeeRoles = useCan("role.manage");
  const [chosen, setChosen] = useState<readonly string[]>(user.roleIds);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await adminApi.setUserRoles(user.id, [...chosen]);
      onSaved();
    } catch (error) {
      setMessage(errorText(error));
      setBusy(false);
    }
  };

  return (
    <div className="adm-card adm-side" role="group" aria-label={`Vai trò của ${user.name}`}>
      <h2>Vai trò của {user.name}</h2>
      {roles.length === 0 ? (
        <p className="muted">{canSeeRoles ? "Chưa tải được danh sách vai trò." : "Để xem và gán vai trò, bạn cần thêm quyền “Vai trò & quyền”. Nhờ quản trị viên cấp thêm."}</p>
      ) : null}
      {roles.map((role) => (
        <label key={role.id} className="adm-check">
          <input type="checkbox" checked={chosen.includes(role.id)}
            onChange={(e) => setChosen(e.target.checked ? [...chosen, role.id] : chosen.filter((id) => id !== role.id))} />
          {role.name}
        </label>
      ))}
      {canSeeRoles ? <Link href="/admin/roles">Mỗi vai trò làm được gì?</Link> : null}
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      <div className="adm-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Huỷ</button>
        <button type="button" className="btn" disabled={busy || roles.length === 0} onClick={() => void save()}>Lưu</button>
      </div>
    </div>
  );
};

export const People = () => {
  const params = useListParams(FILTERS);
  const { q, role } = params.values;
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const key = `${q}|${role}|${params.page}`;
  /** The panel belongs to the page it was opened on. */
  const [editing, setEditing] = useState<{ user: AdminUser; key: string } | null>(null);
  const list = useServerList(params.ready, q, key, () => adminApi.users({ q, roleId: role, page: params.page }));
  useLastPage(list.data, params.page, params.setPage);

  useEffect(() => {
    adminApi.roles().then(setRoles).catch(() => setRoles([]));
  }, []);

  const roleName = (id: string) => roles.find((r) => r.id === id)?.name;

  return (
    <div>
      <PageHeader route="/admin/people" title="Người dùng" purpose="Ai được vào trang quản trị và với vai trò gì." />
      <div className="adm-filters">
        <input type="search" value={q} maxLength={80} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên hoặc email…" aria-label="Tìm người dùng" />
        <SelectFilter label="Vai trò" all="Vai trò: Tất cả" value={role} options={roles.map((r) => [r.id, r.name] as const)} onChange={(value) => params.set({ role: value })} />
      </div>
      {list.failed ? (
        <div className="empty">
          <p>Không tải được danh sách người dùng.</p>
          <button type="button" className="btn btn-secondary" onClick={list.reload}>Thử lại</button>
        </div>
      ) : list.data === null || (list.data.total === 0 && list.stale) ? (
        <p className="empty">Đang tải…</p>
      ) : list.data.total === 0 ? (
        params.filtered ? <NoMatch onClear={params.reset}>Không có người khớp.</NoMatch> : <p className="empty">Chưa có người dùng nào.</p>
      ) : (
        <>
          <div className="adm-split">
            <div className="table-scroll">
              <table className="adm-table">
                <thead><tr><th>Tên</th><th>Email</th><th>Vai trò</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
                <tbody>
                  {list.data.items.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>
                        {user.roleIds.length === 0 ? <span className="muted">Không có quyền quản trị</span> : null}
                        {user.roleIds.map((id) => <span key={id} className="adm-status">{roleName(id) ?? "Vai trò khác"}</span>)}
                      </td>
                      <td>
                        <button type="button" className="btn btn-secondary" aria-label={`Đổi vai trò của ${user.name}`} onClick={() => setEditing({ user, key })}>Đổi vai trò</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {editing?.key === key ? (
              <RolePanel key={editing.user.id} user={editing.user} roles={roles} onClose={() => setEditing(null)}
                onSaved={() => { setEditing(null); list.reload(); }} />
            ) : null}
          </div>
          <Pager page={list.data.page} total={list.data.total} pageSize={list.data.pageSize} noun="người" onPage={params.setPage} />
        </>
      )}
    </div>
  );
};
