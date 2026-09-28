import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const where = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn(() => ({ where }));
  const update = vi.fn(() => ({ set }));
  return { update, set, where };
});
vi.mock("@/lib/db/client", () => ({ db: { update: mocks.update } }));

import { POST } from "@/app/api/webhooks/cloudinary/route";

describe("Cloudinary processing webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CLOUDINARY_API_SECRET = "test-cloudinary-secret";
    mocks.where.mockResolvedValue(undefined);
  });

  it("rejects an invalid callback signature", async () => {
    const response = await POST(new Request("https://gym.example/api/webhooks/cloudinary", {
      method: "POST", headers: { "x-cld-timestamp": String(Math.floor(Date.now() / 1000)), "x-cld-signature": "invalid" }, body: "{}",
    }) as never);
    expect(response.status).toBe(401);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("marks a signed successful transformation ready", async () => {
    const body = JSON.stringify({
      public_id: "daily-habit/site/asset-1", resource_type: "image", secure_url: "https://res.cloudinary.com/gym/image/upload/asset-1.jpg",
      bytes: 2000, width: 1600, height: 900, eager: [{ status: "success", secure_url: "https://res.cloudinary.com/gym/image/upload/w_1920/asset-1.webp" }],
    });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHash("sha256").update(`${body}${timestamp}${process.env.CLOUDINARY_API_SECRET}`).digest("hex");
    const response = await POST(new Request("https://gym.example/api/webhooks/cloudinary", {
      method: "POST", headers: { "x-cld-timestamp": timestamp, "x-cld-signature": signature }, body,
    }) as never);
    expect(response.status).toBe(204);
    expect(mocks.update).toHaveBeenCalledOnce();
    expect(mocks.set).toHaveBeenCalledWith(expect.objectContaining({ status: "ready", secureUrl: expect.stringContaining("res.cloudinary.com") }));
  });
});
