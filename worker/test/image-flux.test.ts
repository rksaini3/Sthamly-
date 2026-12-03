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

describe("generateImage: sirf FLUX", () => {
  it("FLUX se image milti hai, aur koi Gemini network call nahi", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const e = env();
    const out = await generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal });
    expect(out.mimeType).toBe("image/png");
    expect(e.AI.run).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("FLUX fail ho to seedha error, Gemini par fallback nahi", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = env({ AI: { run: vi.fn(async () => { throw new Error("boom"); }) } });
    await expect(
      generateImage(e, { model: "x", prompt: "onion", signal: new AbortController().signal }),
    ).rejects.toBeDefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
