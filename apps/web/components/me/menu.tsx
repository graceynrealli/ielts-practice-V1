import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon } from "../icons";

export const MenuGroup = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="me-group">
    <h2>{title}</h2>
    <ul className="card me-menu">{children}</ul>
  </section>
);

export const MenuRow = ({ href, icon, label, value }: { href: string; icon: ReactNode; label: string; value?: string }) => (
  <li>
    <Link href={href} className="me-row">
      <span className="me-row-ico" aria-hidden="true">{icon}</span>
      <span className="me-row-label">{label}</span>
      {value ? <span className="me-row-value">{value}</span> : null}
      <span className="me-chev" aria-hidden="true"><ChevronRightIcon /></span>
    </Link>
  </li>
);
