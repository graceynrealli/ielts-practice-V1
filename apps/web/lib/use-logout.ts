"use client";

import { useState } from "react";
import { WELCOME_PATH } from "./gate";
import { LOGOUT_ERROR_MESSAGE, flushBeforeLogout, logoutAndClear } from "./logout-flow";
import { logout, sendSyncJob } from "./session";

/**
 * Log-out steps shared by the header and the settings page: send what is still queued, ask before
 * dropping anything that could not be sent, then clear the device and go back to the welcome page.
 * `unsent` is the number of results that could not be sent (null while no confirmation is needed).
 */
export const useLogout = () => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [unsent, setUnsent] = useState<number | null>(null);

  const confirmLogout = async () => {
    setBusy(true);
    setUnsent(null);
    try {
      if (await logoutAndClear(window.localStorage, logout)) {
        window.location.assign(WELCOME_PATH); // back to the signed-out landing page
      } else {
        setError(LOGOUT_ERROR_MESSAGE); // data is kept
      }
    } finally {
      setBusy(false);
    }
  };

  const requestLogout = async () => {
    setBusy(true);
    setError(null);
    let left = 0;
    try {
      left = await flushBeforeLogout(window.localStorage, sendSyncJob);
    } finally {
      setBusy(false);
    }
    if (left > 0) setUnsent(left);
    else await confirmLogout();
  };

  const stay = () => setUnsent(null);

  return { busy, error, unsent, requestLogout, confirmLogout, stay };
};
