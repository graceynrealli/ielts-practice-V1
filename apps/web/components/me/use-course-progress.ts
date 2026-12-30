"use client";

import type { CourseProgress } from "@ielts/shared";
import { useEffect, useState } from "react";
import { loadCourseProgress } from "../../lib/course-client";

/**
 * Vocabulary course progress for "Học tiếp"; null while loading. A guest has none, and a failed load
 * only means the card shows no vocabulary item.
 */
export const useCourseProgress = (source: "server" | "local" | null): CourseProgress[] | null => {
  const [course, setCourse] = useState<CourseProgress[] | null>(null);

  useEffect(() => {
    if (source === null) return;
    if (source === "local") {
      setCourse([]);
      return;
    }
    let alive = true;
    void loadCourseProgress().then((result) => {
      if (alive) setCourse(result.status === "ok" ? result.data : []);
    });
    return () => {
      alive = false;
    };
  }, [source]);

  return course;
};
