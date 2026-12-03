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

describe("editImageWithCloudflare model choice", () => {
  it("model diya ho to wahi chalta hai, warna default klein 4B", async () => {
    const seen: string[] = [];
    const env = {
      AI: {
        run: async (model: string) => {
          seen.push(model);
          return { image: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]).toString("base64") };
        },
      },
    } as never;
    await editImageWithCloudflare(env, { prompt: "x", image, model: "@cf/black-forest-labs/flux-2-klein-9b" }).catch(() => undefined);
    await editImageWithCloudflare(env, { prompt: "x", image }).catch(() => undefined);
    expect(seen[0]).toBe("@cf/black-forest-labs/flux-2-klein-9b");
    expect(seen[1]).toBe("@cf/black-forest-labs/flux-2-klein-4b");
  });
});
