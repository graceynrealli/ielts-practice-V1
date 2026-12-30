import type { CourseProgress } from "@ielts/shared";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { api } from "./api";
import { loadCourseProgress, type CourseDeps } from "./course-progress";
import { useSession } from "./session";
import { deviceStore } from "./storage";

/** Read again each time the screen is shown, so a finished lesson opens the next one. */
export const useCourseProgress = () => {
  const { user, ready } = useSession();
  const signedIn = user !== null;
  const [progress, setProgress] = useState<CourseProgress[] | null>(null);
  const [failed, setFailed] = useState(false);
  const deps = useCallback((): CourseDeps => ({ signedIn, store: deviceStore, api }), [signedIn]);

  const reload = useCallback(() => {
    if (!ready) return;
    setFailed(false);
    loadCourseProgress(deps()).then(setProgress, () => setFailed(true));
  }, [ready, deps]);

  useFocusEffect(reload);
  return { progress, failed, reload, deps, signedIn };
};
