import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LandingPage } from "@/components/landing/landing-page";
import { legalLinks } from "@/content/legal";

vi.mock("next/image", () => ({
  default: ({ alt }: { alt?: string }) => React.createElement("span", { role: alt ? "img" : undefined, "aria-label": alt || undefined }),
}));

// The page reads owner-managed content on the server; these tests use the bundled defaults.
vi.mock("@/lib/ops/public-content", () => ({ getPublicContentOverrides: async () => null }));

vi.mock("@/components/landing/coach-avatar", () => ({
  CoachAvatar: () => React.createElement("span", { "aria-hidden": true }),
}));

describe("LandingPage links", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("points every in-page link at a section that exists", async () => {
    const { container } = render(await LandingPage());
    const hashLinks = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));

    expect(hashLinks.length).toBeGreaterThan(0);
    const missing = hashLinks
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => href.length > 1 && !container.querySelector(`[id="${href.slice(1)}"]`));
    expect(missing).toEqual([]);
  });

  it("links the footer to the privacy notice, accessibility statement, and terms pages", async () => {
    render(await LandingPage());
    const legalNav = screen.getByRole("navigation", { name: "Legal" });

    for (const [label, href] of legalLinks) {
      expect(within(legalNav).getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
  });
});
