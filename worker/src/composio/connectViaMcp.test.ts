import { describe, expect, it } from "vitest";
import { parseConnectResult } from "./connectViaMcp";

const wrap = (obj: unknown) => [{ type: "text", text: JSON.stringify({ data: obj }) }];

describe("parseConnectResult", () => {
  it("redirect_url mile to link", () => {
    const r = parseConnectResult("perplexityai", wrap({ results: { perplexityai: { redirect_url: "https://connect.composio.dev/link/x" } } }));
    expect(r).toEqual({ kind: "link", url: "https://connect.composio.dev/link/x" });
  });
  it("error_message mein setup link ho to setup", () => {
    const r = parseConnectResult("twitter", wrap({ results: { twitter: { error_message: "Set up here: [Set up](https://dashboard.composio.dev/~/org/connect/apps/twitter?open=true)." } } }));
    expect(r.kind).toBe("setup");
    if (r.kind === "setup") expect(r.url).toContain("dashboard.composio.dev");
  });
  it("kuch na mile to error", () => {
    expect(parseConnectResult("x", [{ type: "text", text: "nonsense" }]).kind).toBe("error");
  });
});
