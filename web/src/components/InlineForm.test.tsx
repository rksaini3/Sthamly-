// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseFormSpec } from "./InlineForm";

describe("parseFormSpec", () => {
  it("sahi JSON se fields banata hai, aur type na ho to text", () => {
    const spec = parseFormSpec(
      JSON.stringify({ title: "बजट", submit: "हिसाब", fields: [{ name: "b", label: "बजट", type: "number", default: "500" }, { name: "x", label: "कुछ" }] }),
    );
    expect(spec?.fields).toHaveLength(2);
    expect(spec?.fields[0]?.type).toBe("number");
    expect(spec?.fields[1]?.type).toBe("text");
  });

  it("trailing comma aur smart quotes wala JSON bhi form banta hai", () => {
    const raw = '{"title": "बजट", "fields": [{"name": "b", "label": "बजट", "type": "number",}, {"name": "x", "label": “सामान”,},],}';
    const spec = parseFormSpec(raw);
    expect(spec?.fields).toHaveLength(2);
    expect(spec?.fields[1]?.label).toBe("सामान");
  });

  it("galat JSON ya fields na hon to null", () => {
    expect(parseFormSpec("not json")).toBeNull();
    expect(parseFormSpec(JSON.stringify({ title: "x", fields: [] }))).toBeNull();
    expect(parseFormSpec(JSON.stringify({ title: "x", fields: [{ label: "no name" }] }))).toBeNull();
  });
});
