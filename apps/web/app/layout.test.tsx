import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RootLayout from "./layout";

vi.mock("next/font/google", () => ({ Nunito: () => ({ variable: "font" }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/roadmap" }));
vi.mock("next/link", () => ({ default: (props: ComponentProps<"a">) => <a data-client="" {...props} /> }));
vi.mock("../components/session-guard", () => ({ SessionGuard: () => null }));
vi.mock("../components/motion-applier", () => ({ MotionApplier: () => null }));
vi.mock("../components/site-header", () => ({ SiteHeader: () => null }));
vi.mock("./globals.css", () => ({}));

describe("RootLayout footer", () => {
  it("opens the privacy page without reloading", () => {
    const html = renderToStaticMarkup(<RootLayout>x</RootLayout>);
    expect(html).toMatch(/<footer[^>]*><a data-client="" href="\/privacy"/);
  });
});
