import { describe, expect, it } from "vitest";
import { searchGst } from "./gstRates";

describe("kirana GST khoj", () => {
  it("chawal 5%, ghee 5%, namak 0%", () => {
    expect(searchGst("चावल")[0]?.rate).toBe(5);
    expect(searchGst("घी")[0]?.rate).toBe(5);
    expect(searchGst("नमक")[0]?.rate).toBe(0);
  });

  it("paneer aur UHT doodh 0%", () => {
    expect(searchGst("paneer")[0]?.rate).toBe(0);
    expect(searchGst("uht")[0]?.rate).toBe(0);
  });

  it("detergent 18%", () => {
    expect(searchGst("डिटर्जेंट")[0]?.rate).toBe(18);
  });

  it("chhota ya khaali query par kuch nahi", () => {
    expect(searchGst("")).toEqual([]);
    expect(searchGst("a")).toEqual([]);
  });
});
