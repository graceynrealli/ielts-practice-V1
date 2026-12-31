import Link from "next/link";

const TABS = [
  { href: "/admin/xp/lessons", label: "XP bài học" },
  { href: "/admin/xp/games", label: "XP trò chơi" },
] as const;

export const XpTabs = ({ active }: { active: (typeof TABS)[number]["href"] }) => (
  <nav className="adm-tabs" aria-label="Loại điểm XP">
    {TABS.map((tab) => (
      <Link key={tab.href} href={tab.href} className={tab.href === active ? "adm-tab adm-tab-on" : "adm-tab"} aria-current={tab.href === active ? "page" : undefined}>
        {tab.label}
      </Link>
    ))}
  </nav>
);
