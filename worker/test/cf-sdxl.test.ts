import { describe, expect, it, vi } from "vitest";
import { englishImagePrompt } from "../src/providers/cf-sdxl";

const ctrl = () => new AbortController().signal;

describe("englishImagePrompt", () => {
  it("model ka response trim karke angrezi prompt deta hai", async () => {
    const run = vi.fn(async (_m: string, _i: Record<string, unknown>) => ({ response: "  a real model wearing the product, daylight  " }));
    const out = await englishImagePrompt({ AI: { run } } as any, "मॉडल पर पहनाकर दिखाओ", ctrl());
    expect(out).toBe("a real model wearing the product, daylight");
    expect(run.mock.calls[0]?.[0]).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
  });

  it("AI binding na ho ya fail ho to null", async () => {
    expect(await englishImagePrompt({} as any, "x", ctrl())).toBeNull();
    const run = vi.fn(async () => { throw new Error("down"); });
    expect(await englishImagePrompt({ AI: { run } } as any, "x", ctrl())).toBeNull();
  });
});
