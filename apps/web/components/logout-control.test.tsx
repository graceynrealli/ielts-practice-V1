import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LogoutControl } from "./logout-control";

vi.mock("../lib/session", () => ({ logout: vi.fn(), sendSyncJob: vi.fn() }));

describe("LogoutControl", () => {
  it("renders one log-out button and no confirmation box at first", () => {
    const html = renderToStaticMarkup(<LogoutControl />);
    expect(html.match(/Đăng xuất/g)).toHaveLength(1);
    expect(html).not.toContain("alertdialog");
  });

  it("adds the extra class so the header can hide the button on phones", () => {
    const html = renderToStaticMarkup(<LogoutControl className="logout-header" />);
    expect(html).toContain("btn btn-secondary btn-small logout-header");
  });
});
