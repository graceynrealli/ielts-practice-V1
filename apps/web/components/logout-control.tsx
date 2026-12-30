"use client";

import type { ReactNode } from "react";
import { unsentMessage } from "../lib/logout-flow";
import { useLogout } from "../lib/use-logout";

/** "Đăng xuất" button with the confirmation box shown when some results could not be sent yet. */
export const LogoutControl = ({ className, icon }: { className?: string; icon?: ReactNode }) => {
  const { busy, error, unsent, requestLogout, confirmLogout, stay } = useLogout();

  return (
    <>
      {unsent !== null ? (
        <div role="alertdialog" aria-label="Xác nhận đăng xuất" className="auth-confirm">
          <p>{unsentMessage(unsent)}</p>
          <button type="button" className="btn btn-small" onClick={stay} disabled={busy}>
            Ở lại
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void confirmLogout()} disabled={busy}>
            Vẫn đăng xuất
          </button>
        </div>
      ) : (
        <button type="button" className={`btn btn-secondary btn-small${className ? ` ${className}` : ""}`} onClick={() => void requestLogout()} disabled={busy}>
          {icon}
          Đăng xuất
        </button>
      )}
      {error ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : null}
    </>
  );
};
