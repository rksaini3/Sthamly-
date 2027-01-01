import { describe, expect, it } from "vitest";
import { parseStyle } from "./share-style";

describe("parseStyle", () => {
  it("sahi JSON ko maanta hai", () => {
    expect(parseStyle('{"template":"stat","palette":"sunset","hook":"बड़ी खबर"}')).toEqual({
      template: "stat",
      palette: "sunset",
      hook: "बड़ी खबर",
    });
  });

  it("text ke beech ka JSON bhi nikal leta hai", () => {
    expect(parseStyle('यह रहा: {"template":"quote","palette":"noir","hook":"x"} धन्यवाद')?.template).toBe("quote");
  });

  it("anjaan template ya palette par null", () => {
    expect(parseStyle('{"template":"hacked","palette":"teal","hook":""}')).toBeNull();
    expect(parseStyle('{"template":"hero","palette":"neon","hook":""}')).toBeNull();
  });

  it("khali ya kharab jawab par null", () => {
    expect(parseStyle(null)).toBeNull();
    expect(parseStyle("kuch nahi")).toBeNull();
    expect(parseStyle("{bad json")).toBeNull();
  });

  it("hook 40 akshar par kat jaata hai", () => {
    const style = parseStyle(`{"template":"hero","palette":"teal","hook":"${"अ".repeat(60)}"}`);
    expect(Array.from(style!.hook).length).toBe(40);
  });
});
