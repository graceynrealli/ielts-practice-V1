import Link from "next/link";
import type { ReactNode } from "react";
import { BackIcon } from "../icons";
import "../roadmap.css";
import "./me.css";

/** A page opened from a row of Của tôi: back button, title, content. */
export const SubPage = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="wmain me-page">
    <div className="me-main">
      <div className="me-subhead">
        <Link href="/me" className="me-back" aria-label="Quay lại Của tôi"><BackIcon /></Link>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  </div>
);
