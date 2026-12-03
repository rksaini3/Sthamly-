import { afterEach, describe, expect, it, vi } from "vitest";
import { generateImage } from "../src/providers/image";

// PNG ke shuru ke bytes (base64).
const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function env(extra: Record<string, unknown> = {}) {
  return {
    GEMINI_API_KEY: "should-not-be-used",
    AI: { run: vi.fn(async () => ({ image: PNG_B64 })) },
    ...extra,
  } as any;
}

afterEach(() => vi.restoreAllMocks());

describe("generateImage: FLUX pehle, fail ho to Gemini", () => {
  it("FLUX se image milti hai, to Gemini call nahi hota", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const e = env();
    const out = await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(out.mimeType).toBe("image/png");
    expect(e.AI.run).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("FLUX fail ho to Cloudflare SDXL se image milti hai, Gemini nahi", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = vi
      .fn()
      .mockRejectedValueOnce(new Error("flux down"))
      .mockResolvedValueOnce({ image: PNG_B64 });
    const e = env({ AI: { run } });
    const out = await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(out.mimeType).toBe("image/png");
    expect(run).toHaveBeenCalledTimes(2);
    expect(run.mock.calls[1]?.[0]).toBe("@cf/bytedance/stable-diffusion-xl-lightning");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Gemini flag band ho to FLUX aur SDXL dono fail par bhi Gemini call nahi", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = env({ AI: { run: vi.fn(async () => { throw new Error("boom"); }) } });
    await expect(
      generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal }),
    ).rejects.toBeDefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Gemini flag on ho to hi last fallback ke roop mein Gemini chalta hai", async () => {
    const fetchSpy = vi.fn(async () =>
      new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: PNG_B64 } }] } }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = env({ ENABLE_GEMINI_FALLBACK: "true", AI: { run: vi.fn(async () => { throw new Error("boom"); }) } });
    const out = await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(out.mimeType).toBe("image/png");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("FLUX aur Gemini dono fail ho to FLUX ka error hi", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = env({ AI: { run: vi.fn(async () => { throw new Error("boom"); }) } });
    await expect(
      generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal }),
    ).rejects.toMatchObject({ code: "provider_unavailable" });
  });
});

describe("generateImage: Cloudflare fallback models ka kram", () => {
  it("FLUX aur SDXL fail ho to Leonardo Phoenix chalta hai", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = vi
      .fn()
      .mockRejectedValueOnce(new Error("flux down"))
      .mockRejectedValueOnce(new Error("sdxl down"))
      .mockResolvedValueOnce({ image: PNG_B64 });
    const out = await generateImage(env({ AI: { run } }), {
      model: "x",
      prompt: "onion",
      signal: new AbortController().signal,
    });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[2]?.[0]).toBe("@cf/leonardo/phoenix-1.0");
  });
});

