// @vitest-environment jsdom
import type { Permission } from "@ielts/shared";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminHome } from "./admin-home";
import { AdminShell } from "./admin-shell";

const permissions = vi.fn<() => Promise<Permission[]>>();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/admin", useRouter: () => ({ replace }) }));
vi.mock("../../lib/admin-api", () => ({ adminApi: { permissions: () => permissions() } }));
vi.mock("../../lib/session", () => ({ fetchSession: async () => null }));
vi.mock("../logout-control", () => ({ LogoutControl: () => null }));

beforeEach(() => {
  replace.mockReset();
  permissions.mockReset();
});
afterEach(cleanup);

describe("AdminHome", () => {
  it.each<[Permission[], string]>([
    [["lesson.read_draft"], "/admin/courses"],
    [["vocab.read"], "/admin/courses"],
    [["xp.manage"], "/admin/xp/lessons"],
    [["audit.read"], "/admin/audit"],
    [["user.manage", "role.manage"], "/admin/people"],
  ])("sends %s to the first screen of its menu", async (granted, href) => {
    permissions.mockResolvedValue(granted);
    render(<AdminShell><AdminHome /></AdminShell>);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(href));
  });
});
