import { afterEach, describe, expect, it, vi } from "vitest";
import { generateImage } from "../src/providers/image";

// PNG ke shuru ke bytes (base64).
const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const TEXT_MODEL = "@cf/meta/llama-3.1-8b-instruct";
const ENGLISH = "a stainless steel skimmer on a white background";

// Har model ka jawab: translator ko angrezi prompt, image models ko PNG (ya fail).
function fakeAi(behaviour: Record<string, "ok" | "fail">) {
  return vi.fn(async (model: string, _input: Record<string, unknown>) => {
    if (model === TEXT_MODEL) return { response: ENGLISH };
    if (behaviour[model] === "fail") throw new Error("down");
    return { image: PNG_B64 };
  });
}

function env(run: ReturnType<typeof fakeAi>, extra: Record<string, unknown> = {}) {
  return { GEMINI_API_KEY: "should-not-be-used", AI: { run }, ...extra } as any;
}

const signal = () => new AbortController().signal;

afterEach(() => vi.restoreAllMocks());

describe("generateImage: prompt hamesha angrezi, FLUX pehle", () => {
  it("Hindi prompt pehle angrezi mein badla jaata hai, phir FLUX ko jaata hai", async () => {
    const run = fakeAi({});
    const out = await generateImage(env(run), { model: "x", prompt: "कलछी की फ़ोटो बनाओ", signal: signal() });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[0]?.[0]).toBe(TEXT_MODEL);
    expect(run.mock.calls[1]?.[0]).toBe("@cf/black-forest-labs/flux-1-schnell");
    expect(run.mock.calls[1]?.[1]).toMatchObject({ prompt: ENGLISH });
  });

  it("FLUX fail ho to SDXL, aur wahan bhi angrezi prompt", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const run = fakeAi({ "@cf/black-forest-labs/flux-1-schnell": "fail" });
    const out = await generateImage(env(run), { model: "x", prompt: "onion", signal: signal() });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[2]?.[0]).toBe("@cf/bytedance/stable-diffusion-xl-lightning");
    expect(run.mock.calls[2]?.[1]).toMatchObject({ prompt: ENGLISH });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("FLUX, SDXL, FLUX.2 dev aur Phoenix fail ho to Lucid chalta hai", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = fakeAi({
      "@cf/black-forest-labs/flux-1-schnell": "fail",
      "@cf/bytedance/stable-diffusion-xl-lightning": "fail",
      "@cf/black-forest-labs/flux-2-dev": "fail",
      "@cf/leonardo/phoenix-1.0": "fail",
    });
    const out = await generateImage(env(run), { model: "x", prompt: "onion", signal: signal() });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[5]?.[0]).toBe("@cf/leonardo/lucid-origin");
  });

  it("FLUX fail, SDXL fail ho to FLUX.2 dev chalta hai", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = fakeAi({
      "@cf/black-forest-labs/flux-1-schnell": "fail",
      "@cf/bytedance/stable-diffusion-xl-lightning": "fail",
    });
    const out = await generateImage(env(run), { model: "x", prompt: "onion", signal: signal() });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[3]?.[0]).toBe("@cf/black-forest-labs/flux-2-dev");
  });

  it("anuvad fail ho to model ko Hindi nahi jaata, provider_unavailable aata hai", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = vi.fn(async (model: string) => {
      if (model === TEXT_MODEL) throw new Error("text down");
      return { image: PNG_B64 };
    });
    await expect(
      generateImage(env(run), { model: "x", prompt: "कलछी", signal: signal() }),
    ).rejects.toMatchObject({ code: "provider_unavailable" });
    // Koi image model nahi chalna chahiye (Hindi prompt se bachav).
    expect(run.mock.calls.every(([m]) => m === TEXT_MODEL)).toBe(true);
  });

  it("Gemini flag 'false' ho to sab fail par Gemini ko call nahi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const run = vi.fn(async (model: string) => {
      if (model === TEXT_MODEL) return { response: ENGLISH };
      throw new Error("boom");
    });
    await expect(
      generateImage(env(run, { ENABLE_GEMINI_FALLBACK: "false" }), { model: "x", prompt: "onion", signal: signal() }),
    ).rejects.toBeDefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Gemini default chalu hai: sab Cloudflare fail par last fallback ke roop mein Gemini chalta hai", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.fn(async () =>
      new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: PNG_B64 } }] } }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);
    const run = vi.fn(async (model: string) => {
      if (model === TEXT_MODEL) return { response: ENGLISH };
      throw new Error("boom");
    });
    const out = await generateImage(env(run), {
      model: "x",
      prompt: "onion",
      signal: signal(),
    });
    expect(out.mimeType).toBe("image/png");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
