import { describe, expect, it } from "vitest";
import { sanitizeWebsite } from "./creators";

const PAGE =
  "<!doctype html><html><head><title>राजू</title></head><body>" +
  "<nav><a href='#home'>होम</a> <a href='/about'>हमारे बारे में</a></nav>" +
  "<section><h2>हमारे बारे में</h2><p>विवरण</p></section>" +
  "</body></html>";

describe("sanitizeWebsite link shim", () => {
  it("adds the in-page link handler just before </body>", () => {
    const out = sanitizeWebsite(PAGE);
    const shimAt = out.indexOf("scrollIntoView");
    expect(shimAt).toBeGreaterThan(-1);
    expect(out.lastIndexOf("</body>")).toBeGreaterThan(shimAt);
  });

  it("keeps the CSP meta and does not touch external links", () => {
    const out = sanitizeWebsite(PAGE.replace("</body>", "<a href='https://example.com'>x</a></body>"));
    expect(out).toContain("Content-Security-Policy");
    expect(out).toContain("https://example.com");
    expect(out).toContain("/^(https?:|mailto:|tel:|sms:|whatsapp:)/i");
  });
});

import { withNavShim } from "./app-view";

describe("withNavShim for saved sites", () => {
  it("adds the shim to an old saved page once", () => {
    const old = "<html><body><a href='#home'>होम</a></body></html>";
    const once = withNavShim(old);
    expect(once).toContain("scrollIntoView");
    expect(withNavShim(once)).toBe(once);
  });
});

describe("sanitizeWebsite: phone par fit", () => {
  it("viewport aur overflow rule har page mein hota hai, zoom band nahi", () => {
    const out = sanitizeWebsite("<!doctype html><html><head><title>x</title></head><body><p>नमस्ते</p></body></html>");
    expect(out).toContain('name="viewport"');
    expect(out).not.toMatch(/maximum-scale|user-scalable=no/);
    expect(out).toContain("overflow-x:hidden");
  });
});
