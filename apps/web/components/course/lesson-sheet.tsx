"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A bottom sheet dialog. Escape or a tap outside closes it, and focus goes back to what opened it. */
export const LessonSheet = ({ labelledBy, onClose, children }: { labelledBy: string; onClose: () => void; children: ReactNode }) => {
  const sheet = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    sheet.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return close.current();
      if (event.key !== "Tab" || !sheet.current) return;
      // Tab stays inside the sheet while it is open.
      const items = [...sheet.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (event.shiftKey && (at === first || at === sheet.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && at === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, []);

  return (
    <div className="course-sheet">
      <div className="course-backdrop" onClick={onClose} />
      <div ref={sheet} className="course-sheet-box" role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        <button type="button" className="course-grip" aria-label="Đóng bảng" onClick={onClose} />
        {children}
      </div>
    </div>
  );
};
