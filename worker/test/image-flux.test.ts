import { afterEach, describe, expect, it, vi } from "vitest";
import { generateImage } from "../src/providers/image";

// PNG ke shuru ke bytes (base64).
const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const FLUX_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
const FLUX_DEV = "@cf/black-forest-labs/flux-2-dev";
const ENGLISH = "a stainless steel skimmer on a white background";

// Har model ka jawab: translator ko angrezi prompt, image models ko PNG (ya fail).
function fakeAi(behaviour: Record<string, "ok" | "fail">) {
  return vi.fn(async (model: string, _input: Record<string, unknown>) => {
    if (model === TEXT_MODEL) return { response: ENGLISH };
    if (behaviour[model] === "fail") throw new Error("down");
    return { image: PNG_B64 };
  });
}

// Gemini key nahi: anuvad ka Gemini raasta seedha null, koi network call nahi.
function env(run: ReturnType<typeof fakeAi>) {
  return { AI: { run } } as any;
}

const signal = () => new AbortController().signal;

afterEach(() => vi.restoreAllMocks());

describe("generateImage: sirf FLUX parivaar", () => {
  it("Hindi prompt angrezi mein badal kar FLUX.1 schnell ko jaata hai", async () => {
    const run = fakeAi({});
    const out = await generateImage(env(run), { model: "x", prompt: "कलछी की फ़ोटो बनाओ", signal: signal() });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[0]?.[0]).toBe(TEXT_MODEL);
    expect(run.mock.calls[1]?.[0]).toBe(FLUX_SCHNELL);
    expect(run.mock.calls[1]?.[1]).toMatchObject({ prompt: ENGLISH });
  });

  it("FLUX.1 schnell fail ho to FLUX.2 dev chalta hai, aur SDXL/Leonardo nahi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = fakeAi({ [FLUX_SCHNELL]: "fail" });
    const out = await generateImage(env(run), { model: "x", prompt: "onion", signal: signal() });
    expect(out.mimeType).toBe("image/png");
    expect(run.mock.calls[2]?.[0]).toBe(FLUX_DEV);
    const models = run.mock.calls.map(([m]) => m);
    expect(models.some((m) => m.includes("stable-diffusion") || m.includes("leonardo"))).toBe(false);
  });

  it("sab models (FLUX + SDXL fallback) fail ho to provider_unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = fakeAi({ [FLUX_SCHNELL]: "fail", [FLUX_DEV]: "fail", "@cf/bytedance/stable-diffusion-xl-lightning": "fail" });
    await expect(generateImage(env(run), { model: "x", prompt: "onion", signal: signal() })).rejects.toMatchObject({
      code: "provider_unavailable",
    });
  });

  it("anuvad fail ho to koi image model nahi chalta", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = vi.fn(async (model: string) => {
      if (model === TEXT_MODEL) throw new Error("text down");
      return { image: PNG_B64 };
    });
    await expect(generateImage(env(run), { model: "x", prompt: "कलछी", signal: signal() })).rejects.toMatchObject({
      code: "provider_unavailable",
    });
    expect(run.mock.calls.every(([m]) => m === TEXT_MODEL)).toBe(true);
  });
});
