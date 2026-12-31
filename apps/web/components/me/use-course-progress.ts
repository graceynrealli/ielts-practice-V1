"use client";

import type { CourseProgress } from "@ielts/shared";
import { useEffect, useState } from "react";
import { loadCourseProgress } from "../../lib/course-client";
import { PROGRESS_CHANGED_EVENT } from "../../lib/merge-guest";

/**
 * Vocabulary course progress for "Học tiếp"; null while loading. A guest has none, and a failed load
 * only means the card shows no vocabulary item. A new `attempt` reads it again.
 */
export const useCourseProgress = (source: "server" | "local" | null, attempt = 0): CourseProgress[] | null => {
  const [course, setCourse] = useState<CourseProgress[] | null>(null);

  useEffect(() => {
    if (source === null) return;
    if (source === "local") {
      setCourse([]);
      return;
    }
    let alive = true;
    const load = () => {
      void loadCourseProgress().then((result) => {
        if (alive) setCourse(result.status === "ok" ? result.data : []);
      });
    };
    load();
    window.addEventListener(PROGRESS_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(PROGRESS_CHANGED_EVENT, load);
    };
  }, [source, attempt]);

  return course;
};
