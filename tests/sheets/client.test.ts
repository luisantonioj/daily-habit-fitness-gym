import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ sheets: vi.fn(), append: vi.fn(), get: vi.fn(), update: vi.fn() }));
vi.mock("googleapis", () => ({
  google: {
    auth: { GoogleAuth: class { constructor() {} } },
    sheets: mocks.sheets,
  },
}));

import { appendLeadRow, updateAdminLead, type LeadSheetRow } from "@/lib/sheets/client";

describe("Google Sheets inquiry writes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID = "test-spreadsheet";
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = "test@example.com";
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY = "test-key";
    mocks.sheets.mockReturnValue({ spreadsheets: { values: { append: mocks.append, get: mocks.get, update: mocks.update } } });
    mocks.append.mockResolvedValue({ data: { updates: { updatedRange: "Leads!A2:S2" } } });
    mocks.update.mockResolvedValue({});
  });

  it("stores inquiry submissions as raw cell values", async () => {
    const formulaLikeName = "=IMPORTXML(\"https://example.com\",\"//h1\")";
    const row = Array.from({ length: 19 }, (_, index) => index === 2 ? formulaLikeName : `value-${index}`) as LeadSheetRow;
    await appendLeadRow(row);
    expect(mocks.append).toHaveBeenCalledWith(expect.objectContaining({
      valueInputOption: "RAW",
      requestBody: { values: [row] },
    }));
  });

  it("updates only staff fields by finding the row from its lead ID", async () => {
    const cells = ["lead-123", "2026-09-11T00:00:00.000Z", "Alex", "alex@example.com", "", "email", "Routine", "", "", "website", "", "", "", "sent", "sent-at", "sent", "digest-at", "new", ""];
    mocks.get.mockResolvedValue({ data: { values: [["lead_id"], cells] } });
    const result = await updateAdminLead({ leadId: "lead-123", staffStatus: "contacted", staffNotes: "=2+2", expectedStatus: "new", expectedNotes: "" });
    expect(result.ok).toBe(true);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      range: "Leads!R2:S2", valueInputOption: "RAW", requestBody: { values: [["contacted", "=2+2"]] },
    }));
  });
});
