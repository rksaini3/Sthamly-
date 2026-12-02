import { afterEach, describe, expect, it, vi } from "vitest";
import { generateImage } from "../src/providers/image";

// PNG ke shuru ke bytes (base64).
const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function env(extra: Record<string, unknown> = {}) {
  return {
    GEMINI_API_KEY: "test-key",
    AI: { run: vi.fn(async () => ({ image: PNG_B64 })) },
    ...extra,
  } as any;
}

afterEach(() => vi.restoreAllMocks());

describe("generateImage: Gemini pehle, FLUX fallback", () => {
  it("Gemini se image mili to FLUX nahi chalta", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: PNG_B64 } }] } }] }), { status: 200 }),
    ));
    const e = env();
    const out = await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(out.mimeType).toBe("image/png");
    expect(e.AI.run).not.toHaveBeenCalled();
  });

  it("Gemini fail ho to FLUX par chala jaata hai", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("err", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = env();
    const out = await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(out.mimeType).toBe("image/png");
    expect(e.AI.run).toHaveBeenCalledTimes(1);
  });

  it("GEMINI_API_KEY na ho to seedha FLUX", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const e = env({ GEMINI_API_KEY: undefined });
    await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(e.AI.run).toHaveBeenCalledTimes(1);
  });
});
