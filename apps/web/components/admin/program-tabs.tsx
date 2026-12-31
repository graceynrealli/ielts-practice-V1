import Link from "next/link";

const TABS = [["content", "Nội dung", ""], ["settings", "Nhóm và cài đặt", "/settings"]] as const;

export const ProgramTabs = ({ programId, current }: { programId: string; current: (typeof TABS)[number][0] }) => (
  <nav className="adm-tabs" aria-label="Phần của khoá">
    <Link href="/admin/courses" className="adm-tab">← Mọi khoá</Link>
    {TABS.map(([key, label, path]) => (
      <Link key={key} href={`/admin/courses/${programId}${path}`} className={key === current ? "adm-tab adm-tab-on" : "adm-tab"} aria-current={key === current ? "page" : undefined}>
        {label}
      </Link>
    ))}
  </nav>
);
