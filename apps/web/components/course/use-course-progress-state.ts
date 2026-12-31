"use client";

import type { CourseProgress } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { loadCourseProgress, type Saved } from "../../lib/course-client";

const NONE: CourseProgress[] = [];

/** Course progress of the learner; `loaded` is null while loading. */
export const useCourseProgressState = () => {
  const [loaded, setLoaded] = useState<Saved<CourseProgress[]> | null>(null);
  const reload = useCallback(() => {
    setLoaded(null);
    void loadCourseProgress().then(setLoaded);
  }, []);
  useEffect(reload, [reload]);
  return { loaded, progress: loaded?.status === "ok" ? loaded.data : NONE, reload };
};
