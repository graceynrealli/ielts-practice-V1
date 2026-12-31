import type { ReactNode } from "react";

/** The top of every admin screen: its address, name, what it is for, and its main actions. */
export const PageHeader = ({ route, title, purpose, actions }: { route: string; title: string; purpose: string; actions?: ReactNode }) => (
  <header className="adm-head">
    <div>
      <code>{route}</code>
      <h1>{title}</h1>
      <p>{purpose}</p>
    </div>
    {actions ? <div className="adm-actions">{actions}</div> : null}
  </header>
);
