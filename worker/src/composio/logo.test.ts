import { describe, expect, it } from "vitest";
import { fetchToolkitLogo } from "./logo";

const png = new Uint8Array([137, 80, 78, 71]).buffer;

function fakeFetch(map: Record<string, Response>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    const r = map[url];
    if (!r) return new Response(null, { status: 404 });
    return r.clone();
  }) as typeof fetch;
}

describe("fetchToolkitLogo", () => {
  it("bad slug par kuch fetch nahi karta", async () => {
    expect(await fetchToolkitLogo("../etc", "k", fakeFetch({}))).toBeNull();
  });

  it("logo ko image content-type ke saath lautaata hai", async () => {
    const f = fakeFetch({
      "https://backend.composio.dev/api/v3/toolkits/gmail": new Response(JSON.stringify({ meta: { logo: "https://cdn.example.com/g.png" } }), { status: 200 }),
      "https://cdn.example.com/g.png": new Response(png, { status: 200, headers: { "content-type": "image/png" } }),
    });
    const out = await fetchToolkitLogo("gmail", "k", f);
    expect(out?.contentType).toBe("image/png");
  });

  it("http logo ya non-image par null", async () => {
    const f = fakeFetch({
      "https://backend.composio.dev/api/v3/toolkits/gmail": new Response(JSON.stringify({ meta: { logo: "http://x.test/a.png" } }), { status: 200 }),
    });
    expect(await fetchToolkitLogo("gmail", "k", f)).toBeNull();
  });
});
