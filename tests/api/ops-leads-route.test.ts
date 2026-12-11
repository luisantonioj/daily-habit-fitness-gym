import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireOwner: vi.fn(), getAdminLeads: vi.fn(), updateAdminLead: vi.fn() }));
vi.mock("@/lib/auth/owner", () => ({ requireOwner: mocks.requireOwner }));
vi.mock("@/lib/sheets/client", () => ({ getAdminLeads: mocks.getAdminLeads, updateAdminLead: mocks.updateAdminLead }));

import { GET, PATCH } from "@/app/api/ops/leads/route";

const leadId = "d4bd6384-b5e8-4a3d-a419-73b33da2e5fd";
const savedLead = { leadId, rowNumber: 2, submittedAt: "2026-09-11T00:00:00.000Z", name: "Alex", email: "alex@example.com", phone: "", preferredContactMethod: "email", fitnessGoal: "Routine", message: "", digestStatus: "sent", digestSentAt: "", staffStatus: "contacted", staffNotes: "Call tomorrow" };

describe("owner inquiry route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    mocks.requireOwner.mockResolvedValue({ email: "owner@example.com" });
    mocks.getAdminLeads.mockResolvedValue([savedLead]);
    mocks.updateAdminLead.mockResolvedValue({ ok: true, lead: savedLead });
  });

  it("keeps Sheet inquiries private", async () => {
    mocks.requireOwner.mockResolvedValue(null);
    const response = await GET(new Request("http://localhost/api/ops/leads") as never);
    expect(response.status).toBe(401);
    expect(mocks.getAdminLeads).not.toHaveBeenCalled();
  });

  it("shows a conflict when the Sheet changed since the owner opened the inquiry", async () => {
    mocks.updateAdminLead.mockResolvedValue({ ok: false, reason: "conflict" });
    const response = await PATCH(new Request("http://localhost/api/ops/leads", {
      method: "PATCH", headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ leadId, staffStatus: "closed", staffNotes: "Done", expectedStatus: "new", expectedNotes: "" }),
    }) as never);
    expect(response.status).toBe(409);
    expect(mocks.updateAdminLead).toHaveBeenCalledWith({ leadId, staffStatus: "closed", staffNotes: "Done", expectedStatus: "new", expectedNotes: "" });
  });

  it("does not allow changing the follow-up status to an unlisted value", async () => {
    const response = await PATCH(new Request("http://localhost/api/ops/leads", {
      method: "PATCH", headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ leadId, staffStatus: "sent", staffNotes: "", expectedStatus: "new", expectedNotes: "" }),
    }) as never);
    expect(response.status).toBe(400);
    expect(mocks.updateAdminLead).not.toHaveBeenCalled();
  });
});
