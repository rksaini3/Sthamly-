import { describe, expect, it } from "vitest";
import { readCardBody } from "./cards";

function req(body: unknown, contentType = "application/json"): Request {
  return new Request("https://api.test/api/cards", {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("readCardBody", () => {
  it("accepts a news card with headline, source and date", async () => {
    const out = await readCardBody(req({ kind: "news", headline: "  कमल योजना  ", source: "Amar Ujala", date: "18 दिसंबर" }));
    expect(out).toEqual({ kind: "news", headline: "कमल योजना", message: "", source: "Amar Ujala", date: "18 दिसंबर" });
  });

  it("requires a news headline", async () => {
    await expect(readCardBody(req({ kind: "news", headline: "   " }))).rejects.toMatchObject({ code: "invalid_request" });
  });

  it("accepts a status poster with a title or a message", async () => {
    const out = await readCardBody(req({ kind: "status", title: "सुप्रभात" }));
    expect(out.kind).toBe("status");
    expect(out.headline).toBe("सुप्रभात");
    await expect(readCardBody(req({ kind: "status", title: "", message: "" }))).rejects.toMatchObject({ code: "invalid_request" });
  });

  it("rejects an unknown kind and wrong content type", async () => {
    await expect(readCardBody(req({ kind: "video", headline: "x" }))).rejects.toMatchObject({ code: "invalid_request" });
    await expect(readCardBody(req({ kind: "news", headline: "x" }, "text/plain"))).rejects.toMatchObject({ code: "invalid_request" });
  });

  it("clips long text by characters, not bytes", async () => {
    const long = "क".repeat(500);
    const out = await readCardBody(req({ kind: "news", headline: long }));
    expect(Array.from(out.headline)).toHaveLength(180);
  });

  it("rejects non-string fields", async () => {
    await expect(readCardBody(req({ kind: "news", headline: 42 }))).rejects.toMatchObject({ code: "invalid_request" });
  });
});
