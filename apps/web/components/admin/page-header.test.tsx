// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PageHeader } from "./page-header";

afterEach(cleanup);

describe("PageHeader", () => {
  it("shows the address, title, purpose and actions", () => {
    render(<PageHeader route="/admin/audit" title="Nhật ký" purpose="Ai đã làm gì." actions={<button type="button">Tải lại</button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "Nhật ký" })).toBeTruthy();
    expect(screen.getByText("/admin/audit")).toBeTruthy();
    expect(screen.getByText("Ai đã làm gì.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tải lại" })).toBeTruthy();
  });
});
