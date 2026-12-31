import Link from "next/link";
import type { ReactNode } from "react";
import { BackIcon, CloseIcon } from "../icons";

/** The bar of the study screens: leave on the left, the title, an optional button on the right. */
export const StudyTopBar = ({ title, closeHref, closeLabel, back = false, right }: {
  title: string; closeHref: string; closeLabel: string; back?: boolean; right?: ReactNode;
}) => (
  <div className="course-bar">
    <Link href={closeHref} className="course-icon-btn" aria-label={closeLabel}>{back ? <BackIcon /> : <CloseIcon />}</Link>
    <p className="course-bar-title">{title}</p>
    {right}
  </div>
);
