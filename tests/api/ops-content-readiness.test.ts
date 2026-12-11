import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireOwner: vi.fn(), readDocuments: vi.fn() }));
vi.mock("@/lib/auth/owner", () => ({ requireOwner: mocks.requireOwner }));
vi.mock("@/lib/ops/content", () => ({ CONTENT_COLLECTIONS: ["hero", "coaches", "community", "offerings", "settings"], readDocuments: mocks.readDocuments }));

import { GET } from "@/app/api/ops/content/route";

describe("owner content readiness response", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireOwner.mockResolvedValue({ email: "owner@example.com" });
    mocks.readDocuments.mockResolvedValue([]);
    process.env.ADMIN_CONTENT_ENABLED = "false";
  });

  it("reports missing and invalid collections separately while returning the valid sections", async () => {
    mocks.readDocuments.mockResolvedValue([
      { collection: "hero", payload: { title: "Welcome", description: "", desktopVideo: null, mobileVideo: null, poster: null }, revision: 1, payloadVersion: 2, updatedAt: "2026-09-29T00:00:00.000Z" },
      { collection: "coaches", payload: { items: "not an array" }, revision: 1, payloadVersion: 2, updatedAt: "2026-09-29T00:00:00.000Z" },
    ]);
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.documents.map((doc: { collection: string }) => doc.collection)).toEqual(["hero"]);
    expect(body.readiness).toEqual({ missing: ["community", "offerings", "settings"], invalid: ["coaches"], publishingEnabled: false });
  });

  it("identifies provider failures instead of treating them as empty content", async () => {
    mocks.readDocuments.mockRejectedValue(new Error("database offline"));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: "Content could not be loaded. Check the Neon connection and run migrations." });
  });

  it("does not read readiness for a visitor without the owner session", async () => {
    mocks.requireOwner.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
    expect(mocks.readDocuments).not.toHaveBeenCalled();
  });
});
