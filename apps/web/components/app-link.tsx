"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { ADMIN_HOME_PATH } from "../lib/gate";

type AppLinkProps = Omit<ComponentProps<"a">, "href"> & { href: string };

/**
 * An internal link that changes page without reloading, so answers shared in memory (session, admin, stats) are kept.
 * Inside /admin it stays a full page load: the editors rely on beforeunload to warn about unsaved work.
 */
export const AppLink = ({ href, ...props }: AppLinkProps) => {
  const path = usePathname() ?? "";
  const inAdmin = path === ADMIN_HOME_PATH || path.startsWith(`${ADMIN_HOME_PATH}/`);
  return inAdmin ? <a href={href} {...props} /> : <Link href={href} {...props} />;
};
