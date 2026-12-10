import { describe, expect, it } from "vitest";
import { buildRunMessage, parseCreate, parseInputs } from "./custom-tools";

describe("parseCreate", () => {
  it("sahi tool banta hai", () => {
    expect(parseCreate({ name: "दाम", fields: [{ label: "कीमत" }], rule: "छोटा जवाब दो" })).toEqual({
      name: "दाम",
      fields: [{ label: "कीमत" }],
      rule: "छोटा जवाब दो",
    });
  });
  it("खाली नाम, नियम या बिना इनपुट के मना है", () => {
    expect(typeof parseCreate({ name: "", fields: [{ label: "a" }], rule: "x" })).toBe("string");
    expect(typeof parseCreate({ name: "a", fields: [{ label: "a" }], rule: "" })).toBe("string");
    expect(typeof parseCreate({ name: "a", fields: [], rule: "x" })).toBe("string");
  });
  it("6 से ज़्यादा इनपुट मना है", () => {
    const fields = Array.from({ length: 7 }, (_, i) => ({ label: `f${i}` }));
    expect(typeof parseCreate({ name: "a", fields, rule: "x" })).toBe("string");
  });
});

describe("parseInputs", () => {
  it("इनपुट की गिनती मिलनी चाहिए", () => {
    expect(parseInputs({ inputs: ["1", "2"] }, 2)).toEqual(["1", "2"]);
    expect(typeof parseInputs({ inputs: ["1"] }, 2)).toBe("string");
  });
  it("सिर्फ़ लिखे हुए इनपुट", () => {
    expect(typeof parseInputs({ inputs: [1, 2] }, 2)).toBe("string");
  });
});

describe("buildRunMessage", () => {
  it("हर इनपुट लेबल के साथ", () => {
    expect(buildRunMessage([{ label: "कीमत" }, { label: "मात्रा" }], ["100", "3"])).toBe("कीमत: 100\nमात्रा: 3");
  });
});
