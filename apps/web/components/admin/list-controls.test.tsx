// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_PAGE_SIZE, Pager, paginate, useListParams } from "./list-controls";

beforeEach(() => window.history.replaceState(null, "", "/admin"));
afterEach(cleanup);

const DEFAULTS = { q: "", level: "" };

describe("useListParams", () => {
  it("starts from the address", () => {
    window.history.replaceState(null, "", "/admin?q=thi&page=3&other=1");
    const { result } = renderHook(() => useListParams(DEFAULTS));
    expect(result.current.values).toEqual({ q: "thi", level: "" });
    expect(result.current.page).toBe(3);
    expect(result.current.filtered).toBe(true);
  });

  it("writes filters to the address and goes back to page 1", () => {
    window.history.replaceState(null, "", "/admin?page=3&other=1");
    const { result } = renderHook(() => useListParams(DEFAULTS));
    act(() => result.current.set({ level: "A2" }));
    expect(result.current.page).toBe(1);
    expect(window.location.search).toBe("?other=1&level=A2");
    act(() => result.current.setPage(2));
    expect(window.location.search).toBe("?other=1&level=A2&page=2");
  });

  it("clears every filter at once", () => {
    window.history.replaceState(null, "", "/admin?q=thi&level=A1&page=2");
    const { result } = renderHook(() => useListParams(DEFAULTS));
    act(() => result.current.reset());
    expect(result.current.values).toEqual(DEFAULTS);
    expect(result.current.filtered).toBe(false);
    expect(window.location.search).toBe("");
  });

  it.each(["0", "-2", "abc", "1.5"])("treats page=%s as the first page", (page) => {
    window.history.replaceState(null, "", `/admin?page=${page}`);
    expect(renderHook(() => useListParams(DEFAULTS)).result.current.page).toBe(1);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 30 }, (_, i) => i);

  it("cuts one page", () => {
    expect(paginate(items, 2)).toEqual({ items: items.slice(ADMIN_PAGE_SIZE), page: 2, total: 30, pageSize: ADMIN_PAGE_SIZE });
  });

  it("falls back to the last page when the page is past the end", () => {
    expect(paginate(items, 9).page).toBe(2);
    expect(paginate([], 4)).toMatchObject({ items: [], page: 1, total: 0 });
  });
});

describe("Pager", () => {
  it("says where you are and moves by one", () => {
    const onPage = vi.fn();
    render(<Pager page={2} total={60} pageSize={25} noun="bài" onPage={onPage} />);
    expect(screen.getByText("Trang 2/3 · 60 bài")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Trước" }));
    fireEvent.click(screen.getByRole("button", { name: "Sau" }));
    expect(onPage.mock.calls).toEqual([[1], [3]]);
  });

  it("stops at both ends", () => {
    render(<Pager page={1} total={5} pageSize={25} noun="bài" onPage={() => undefined} />);
    expect((screen.getByRole("button", { name: "Trước" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Sau" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
