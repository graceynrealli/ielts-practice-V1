"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { NEW_UNIT } from "../../lib/editor-steps";
import { LessonEditorProvider } from "./lesson-editor";

/** Reads the version from the address for the provider, which lives in the layout of the four step routes. */
export const EditorLayout = ({ courseId, unitId, children }: { courseId: string; unitId: string; children: ReactNode }) => {
  const version = Number(useSearchParams().get("v") ?? "");
  return (
    <LessonEditorProvider courseId={courseId} lessonId={unitId === NEW_UNIT ? null : unitId} {...(Number.isInteger(version) && version > 0 ? { versionNumber: version } : {})}>
      {children}
    </LessonEditorProvider>
  );
};
