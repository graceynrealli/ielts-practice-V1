"use client";

import { useEffect, useState } from "react";
import { returnPath } from "../lib/gate";
import { isInAppBrowser } from "../lib/in-app-browser";

/**
 * Tells a visitor inside a chat app to open the page in a real browser, with the link to take there. The sign-in button
 * stays: the detection is a guess from the user agent.
 */
export const InAppBrowserNotice = () => {
  // Null on the server and in a normal browser: the user agent is only known after mounting.
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  /** The browser has no clipboard: the link is shown to copy by hand. */
  const [byHand, setByHand] = useState(false);

  useEffect(() => {
    if (isInAppBrowser(navigator.userAgent)) setLink(`${window.location.origin}${returnPath(window.location.search)}`);
  }, []);

  if (!link) return null;

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setByHand(true);
    }
  };

  return (
    <div className="in-app-notice" role="note">
      <p>Bạn đang mở trang trong một ứng dụng khác (Zalo, Messenger…), nên có thể không đăng nhập Google được.</p>
      <p>Hãy sao chép link rồi mở bằng Chrome hoặc Safari.</p>
      <button type="button" className="btn btn-secondary" onClick={() => void copy()}>
        {copied ? "Đã sao chép link" : "Sao chép link"}
      </button>
      {byHand && (
        <p>
          Chọn cả đường link này rồi sao chép: <span className="in-app-link">{link}</span>
        </p>
      )}
    </div>
  );
};
