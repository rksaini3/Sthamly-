import { describe, expect, it, vi } from "vitest";
import { openAiImage, paidImageOn } from "../src/providers/cf-openai-image";

const image = { base64: "AAAA", mimeType: "image/png" as const };
const signal = () => new AbortController().signal;

describe("paid OpenAI image gate", () => {
  it("flag band ho to AI call nahi, provider_unavailable", async () => {
    const run = vi.fn();
    await expect(openAiImage({ AI: { run } } as any, { prompt: "x", image, signal: signal() })).rejects.toMatchObject({
      code: "provider_unavailable",
    });
    expect(run).not.toHaveBeenCalled();
    expect(paidImageOn({} as any)).toBe(false);
  });

  it("flag on ho to gpt-image-2 ko images array ke saath call", async () => {
    const run = vi.fn(async (_m: string, _i: Record<string, unknown>) => ({ result: { image: "" } }));
    await expect(
      openAiImage({ AI: { run }, ENABLE_PAID_IMAGE: "true" } as any, { prompt: "x", image, signal: signal() }),
    ).rejects.toBeDefined();
    expect(run.mock.calls[0]?.[0]).toBe("openai/gpt-image-2");
    expect((run.mock.calls[0]?.[1] as any).images).toHaveLength(1);
  });
});
