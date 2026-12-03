import { describe, expect, it } from "vitest";
import { ApiError } from "../src/errors";
import { editImageWithCloudflare } from "../src/providers/cf-image-edit";

const image = { base64: Buffer.from("png-bytes").toString("base64"), mimeType: "image/png" as const };

describe("editImageWithCloudflare errors", () => {
  it("AI binding ka plain error provider_unavailable ban jaata hai, internal nahi", async () => {
    const env = { AI: { run: async () => { throw new Error("model blew up"); } } } as never;
    const err = await editImageWithCloudflare(env, { prompt: "x", image }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("provider_unavailable");
  });
  it("output mein image na ho to provider_unavailable", async () => {
    const env = { AI: { run: async () => ({}) } } as never;
    const err = await editImageWithCloudflare(env, { prompt: "x", image }).catch((e: unknown) => e);
    expect((err as ApiError).code).toBe("provider_unavailable");
  });
});
