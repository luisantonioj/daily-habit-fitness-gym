import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireOwner: vi.fn(), readDocument: vi.fn(), writeDocument: vi.fn(), contentUsesOnlyReadyMedia: vi.fn(), cleanMediaRemovedBySave: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/owner", () => ({ requireOwner: mocks.requireOwner }));
vi.mock("@/lib/ops/content", () => ({ CONTENT_COLLECTIONS: ["hero", "coaches", "community", "offerings", "settings"], readDocument: mocks.readDocument, writeDocument: mocks.writeDocument }));
vi.mock("@/lib/ops/media-cleanup", () => ({ cleanMediaRemovedBySave: mocks.cleanMediaRemovedBySave }));
vi.mock("@/lib/ops/media-assets", () => ({ contentUsesOnlyReadyMedia: mocks.contentUsesOnlyReadyMedia }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { GET, PUT } from "@/app/api/ops/content/[collection]/route";

const hero = { title: "Welcome", description: "A short intro", desktopVideo: null, mobileVideo: null, poster: null };

describe("owner-managed website content route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    mocks.requireOwner.mockResolvedValue({ email: "owner@example.com" });
    mocks.readDocument.mockResolvedValue(null);
    mocks.writeDocument.mockResolvedValue({ ok: true, revision: 1 });
    mocks.contentUsesOnlyReadyMedia.mockResolvedValue(true);
    mocks.cleanMediaRemovedBySave.mockResolvedValue(undefined);
  });

  it("does not read private content without the owner session", async () => {
    mocks.requireOwner.mockResolvedValue(null);
    const response = await GET(new Request("http://localhost/api/ops/content/hero") as never, { params: Promise.resolve({ collection: "hero" }) });
    expect(response.status).toBe(401);
    expect(mocks.readDocument).not.toHaveBeenCalled();
  });

  it("rejects invalid content before writing", async () => {
    const response = await PUT(new Request("http://localhost/api/ops/content/hero", {
      method: "PUT", headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ payload: { ...hero, title: "" }, revision: 0 }),
    }) as never, { params: Promise.resolve({ collection: "hero" }) });
    expect(response.status).toBe(400);
    expect(mocks.writeDocument).not.toHaveBeenCalled();
  });

  it("saves a valid section, clears old media safely, and revalidates the public page", async () => {
    mocks.readDocument.mockResolvedValue({ collection: "hero", payload: hero, revision: 1, updatedAt: new Date().toISOString() });
    mocks.writeDocument.mockResolvedValue({ ok: true, revision: 2 });
    const response = await PUT(new Request("http://localhost/api/ops/content/hero", {
      method: "PUT", headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ payload: hero, revision: 1 }),
    }) as never, { params: Promise.resolve({ collection: "hero" }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, revision: 2 });
    expect(mocks.writeDocument).toHaveBeenCalledWith("hero", hero, 1);
    expect(mocks.cleanMediaRemovedBySave).toHaveBeenCalledOnce();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("rejects writes from an untrusted browser origin", async () => {
    const response = await PUT(new Request("http://localhost/api/ops/content/hero", {
      method: "PUT", headers: { origin: "https://attacker.example", "content-type": "application/json" },
      body: JSON.stringify({ payload: hero, revision: 0 }),
    }) as never, { params: Promise.resolve({ collection: "hero" }) });
    expect(response.status).toBe(403);
    expect(mocks.writeDocument).not.toHaveBeenCalled();
  });
});
