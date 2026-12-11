import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LegalPage } from "@/components/legal/legal-page";
import { accessibilityStatement, legalLinks, privacyNotice, termsOfUse } from "@/content/legal";

vi.mock("next/image", () => ({
  default: () => React.createElement("span", { "aria-hidden": true }),
}));

describe("LegalPage", () => {
  afterEach(() => cleanup());

  it.each([privacyNotice, accessibilityStatement, termsOfUse])("renders the $title with every section and the review notice", (document) => {
    render(<LegalPage document={document} />);

    expect(screen.getByRole("heading", { level: 1, name: document.title })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(/draft for owner review/i);
    for (const section of document.sections) {
      expect(screen.getByRole("heading", { level: 2, name: section.heading })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: /daily habit fitness gym home/i })).toHaveAttribute("href", "/");
  });

  it("links every legal page and marks the current one", () => {
    render(<LegalPage document={privacyNotice} />);
    const nav = screen.getByRole("navigation", { name: "Legal" });

    for (const [label, href] of legalLinks) {
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
    expect(within(nav).getByRole("link", { name: "Privacy Notice" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Terms of Use" })).not.toHaveAttribute("aria-current");
  });

  it("lists only the fields the lead form actually collects", () => {
    const collected = privacyNotice.sections.find((section) => section.heading === "What we collect");
    expect(collected?.items?.join(" ")).toMatch(/name and email/i);
    expect(collected?.items?.join(" ")).toMatch(/phone number, if you choose/i);
    expect(collected?.items?.join(" ")).not.toMatch(/medical|payment/i);
  });
});
