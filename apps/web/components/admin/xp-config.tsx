"use client";

import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty, type XpConfigAdmin } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@ielts/shared";
import { adminApi, Conflict, UnexpectedResponse, ValidationFailed, xpConflictConfig } from "../../lib/admin-api";
import { describeXpDetail, hasRowVersionError, isZero, parseXpForm, sameValues, serverFieldErrors, toFormText, type XpFieldErrors, type XpFormText } from "../../lib/xp-form";
import { useCan } from "./admin-shell";
import { ChangeSummary } from "./change-summary";

type Load = { status: "loading" } | { status: "error"; forbidden: boolean } | { status: "ready"; config: XpConfigAdmin };

export const XpConfig = () => {
  const allowed = useCan("xp.manage");
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [text, setText] = useState<XpFormText>({ easy: "", medium: "", hard: "" });
  const [errors, setErrors] = useState<XpFieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /** Set on a 409: the newer config the other person saved. */
  const [conflict, setConflict] = useState<{ newer: XpConfigAdmin | null } | null>(null);

  const apply = useCallback((config: XpConfigAdmin) => {
    setLoad({ status: "ready", config });
    setText(toFormText(config));
    setErrors({});
    setConflict(null);
    setMessage(null);
  }, []);

  const fetchConfig = useCallback(() => {
    setLoad({ status: "loading" });
    adminApi.xpConfig().then(apply).catch((error: unknown) => setLoad({ status: "error", forbidden: error instanceof ApiError && error.status === 403 }));
  }, [apply]);

  useEffect(() => {
    if (allowed) fetchConfig();
  }, [allowed, fetchConfig]);

  if (!allowed) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  if (load.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Đang tải điểm XP">
        <div className="adm-card">{DIFFICULTIES.map((d) => <div key={d} className="lv-skeleton" aria-hidden="true" />)}</div>
      </div>
    );
  }
  if (load.status === "error") {
    return (
      <div>
        <p className="empty" role="alert">{load.forbidden ? "Bạn chưa được cấp quyền xem điểm XP." : "Không tải được điểm XP."}</p>
        {!load.forbidden && <button type="button" className="btn" onClick={fetchConfig}>Thử lại</button>}
      </div>
    );
  }

  const { config } = load;
  const edit = (d: Difficulty, value: string) => {
    setText((cur) => ({ ...cur, [d]: value }));
    setErrors((cur) => ({ ...cur, [d]: undefined }));
    setSaved(false);
    setMessage(null);
  };

  const save = async () => {
    const result = parseXpForm(text, config.rowVersion);
    if (!result.ok) {
      setErrors(result.errors);
      setSaved(false);
      return;
    }
    setBusy(true);
    setSaved(false);
    setMessage(null);
    try {
      const next = await adminApi.saveXpConfig(result.body);
      apply(next);
      setSaved(true);
    } catch (error) {
      if (error instanceof Conflict) {
        setConflict({ newer: xpConflictConfig(error) });
        setMessage("Có người vừa sửa cấu hình XP.");
      } else if (error instanceof ValidationFailed) {
        if (hasRowVersionError(error.errors)) {
          setConflict({ newer: null });
          setMessage("Cấu hình đã đổi từ lúc bạn mở trang. Tải lại rồi nhập lại giá trị.");
        } else {
          setErrors(serverFieldErrors(error.errors));
          setMessage("Giá trị chưa hợp lệ.");
        }
      } else if (error instanceof UnexpectedResponse) {
        // The server answered OK, so the save may have gone through: show what is stored instead of claiming failure.
        setMessage("Chưa đọc được phản hồi của máy chủ, nên chưa rõ đã lưu hay chưa. Đang tải lại giá trị hiện tại, hãy kiểm tra.");
        fetchConfig();
      } else {
        setMessage("Không lưu được. Kiểm tra mạng rồi thử lại. Giá trị bạn nhập vẫn còn đó.");
      }
    } finally {
      setBusy(false);
    }
  };

  /** Keep what I typed but work from the newer version, so the next save is not a conflict again. */
  const reapply = () => {
    if (!conflict?.newer) return;
    setLoad({ status: "ready", config: conflict.newer });
    setConflict(null);
    setMessage(null);
  };

  const newer = conflict?.newer ?? null;
  const parsedForm = parseXpForm(text, config.rowVersion);
  const unchanged = parsedForm.ok && sameValues(config, parsedForm.body);
  const changes = parsedForm.ok ? (describeXpDetail({ old: config, new: parsedForm.body }) ?? []) : [];

  return (
    <div>
      <p className="muted">Điểm nhận được khi đạt một mức lần đầu của mỗi bài. Đổi giá trị chỉ áp dụng cho các lần đạt sau đó.</p>
      <p>{`Đang dùng: ${DIFFICULTIES.map((d) => `${DIFFICULTY_LABEL[d]} ${config[d]}`).join(" · ")}`}</p>
      <form className="adm-card" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {DIFFICULTIES.map((d) => {
          const error = errors[d];
          const errorId = `xp-${d}-error`;
          return (
            <div key={d} className="adm-xp-row">
              <label className="field adm-field adm-narrow">
                <span>{DIFFICULTY_LABEL[d]}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={text[d]}
                  disabled={busy}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  onChange={(e) => edit(d, e.target.value)}
                />
              </label>
              {error && <p id={errorId} className="adm-error" role="alert">{error}</p>}
              {!error && isZero(text[d]) && <p className="muted">Mức này sẽ không thưởng XP.</p>}
            </div>
          );
        })}
        <ChangeSummary changes={changes} />
        <div className="adm-actions">
          <button type="submit" className="btn" disabled={busy}>{busy ? "Đang lưu…" : "Lưu"}</button>
          {saved && <span className="adm-ok" role="status">Đã lưu</span>}
          {!saved && unchanged && !message && <span className="muted">Chưa có thay đổi.</span>}
        </div>
        <p className="muted">
          Cập nhật lần cuối: {new Date(config.updatedAt).toLocaleString("vi-VN")}. Học viên thấy giá trị mới trong tối đa 30 giây.
        </p>
      </form>

      {message && !conflict && <p role="alert" className="adm-error">{message}</p>}
      {conflict && (
        <div className="adm-error" role="alert">
          <p>{message ?? "Có người vừa sửa cấu hình XP."}</p>
          {newer && <p>Giá trị mới: {DIFFICULTIES.map((d) => `${DIFFICULTY_LABEL[d]} ${newer[d]}`).join(" · ")}</p>}
          <div className="adm-actions">
            {newer
              ? <button type="button" className="btn btn-secondary btn-small" onClick={() => apply(newer)}>Tải giá trị mới (bỏ thay đổi của bạn)</button>
              : <button type="button" className="btn btn-secondary btn-small" onClick={fetchConfig}>Tải lại</button>}
            {newer && <button type="button" className="btn btn-secondary btn-small" onClick={reapply}>Giữ giá trị của tôi và lưu lại</button>}
          </div>
        </div>
      )}
    </div>
  );
};
