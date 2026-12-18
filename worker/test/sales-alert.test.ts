import { describe, expect, it } from "vitest";
import { buildAlertText, sendSalesAlert } from "../src/sales-alert";

describe("sales lead alert", () => {
  it("message mein sab jaankari, khali field par —", () => {
    const text = buildAlertText({ name: "Ravi", email: "r@x.in", company: null, team_size: "30 seats", message: null });
    expect(text).toContain("नाम: Ravi");
    expect(text).toContain("कंपनी: —");
    expect(text).toContain("टीम का आकार: 30 seats");
  });

  it("key ya recipient na ho to alert skip (false), koi fetch nahi", async () => {
    const lead = { name: "A", email: "a@b.c", company: null, team_size: null, message: null };
    expect(await sendSalesAlert({ STATE: {} } as never, lead)).toBe(false);
    expect(await sendSalesAlert({ RESEND_API_KEY: "k" } as never, lead)).toBe(false);
  });
});
