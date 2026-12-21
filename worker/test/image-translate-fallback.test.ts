import { describe, expect, it } from "vitest";
import { promptForImageModel } from "../src/providers/cf-sdxl";
import { failureReason } from "../src/routes/chat";
import type { Env } from "../src/env";

describe("image prompt translation", () => {
  it("anuvad fail ho (AI binding aur Gemini key dono nahi) to asli prompt jaata hai, error nahi", async () => {
    const out = await promptForImageModel({} as Env, "Ek chalti hui train bnao", new AbortController().signal);
    expect(out).toBe("Ek chalti hui train bnao");
  });
  it("Devanagari prompt par anuvad fail ho to pehle ki tarah error (garbage image nahi)", async () => {
    await expect(promptForImageModel({} as Env, "चलती हुई ट्रेन", new AbortController().signal)).rejects.toMatchObject({
      code: "provider_unavailable",
    });
  });
});

describe("failureReason", () => {
  it("code nahi dikhata, saaf wajah deta hai", () => {
    expect(failureReason("provider_unavailable")).not.toContain("provider_unavailable");
    expect(failureReason("provider_unavailable")).toContain("व्यस्त");
    expect(failureReason(null)).toContain("कोशिश");
  });
});
