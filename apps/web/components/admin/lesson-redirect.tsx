"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { adminApi } from "../../lib/admin-api";
import { DEFAULT_COURSE, unitPath } from "../../lib/editor-steps";

/** The new address carries a course: the first one the lesson sits in. */
export const LessonRedirect = ({ lessonId, version }: { lessonId: string; version?: string }) => {
  const router = useRouter();
  useEffect(() => {
    const go = (courseId: string) =>
      router.replace(`${unitPath(courseId, lessonId)}/info${version ? `?v=${encodeURIComponent(version)}` : ""}`);
    adminApi.placements("lesson", lessonId).then((p) => go(p[0]?.programId ?? DEFAULT_COURSE)).catch(() => go(DEFAULT_COURSE));
  }, [lessonId, version, router]);
  return <p className="empty">Đang mở bài…</p>;
};
