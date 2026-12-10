import { describe, expect, it } from "vitest";
import { addCustom, MAX_PER_CATEGORY, recordQuery, removePrompt, togglePin, type SmartStore } from "./smartPrompts";

describe("custom shortcuts", () => {
  it("5 se zyada nahi, aur khaali ya dohraya nahi", () => {
    let store: SmartStore = {};
    for (let i = 0; i < MAX_PER_CATEGORY; i++) store = addCustom(store, "shop", `सवाल ${i}`, `id${i}`).store;
    const sixth = addCustom(store, "shop", "छठा", "x");
    expect(sixth.error).toBeTruthy();
    expect(addCustom({}, "shop", "  ", "y").error).toBeTruthy();
    const dup = addCustom(addCustom({}, "shop", "नमस्ते", "a").store, "shop", "  नमस्ते ", "b");
    expect(dup.error).toBeTruthy();
  });
  it("पिन और हटाना", () => {
    const s: SmartStore = addCustom({}, "shop", "सवाल", "a").store;
    const pinned = togglePin(s, "shop", "a");
    expect(pinned.shop?.[0]?.pinned).toBe(true);
    expect(removePrompt(pinned, "shop", "a").shop).toEqual([]);
  });
});

describe("auto shortcut", () => {
  it("तीसरी बार दोहराने पर auto slot बनता है", () => {
    let store: SmartStore = {};
    let counts = {};
    for (let i = 0; i < 3; i++) {
      const r = recordQuery(store, counts, "shop", "मेरे प्रोडक्ट का विज्ञापन लिखो", `auto${i}`);
      store = r.store;
      counts = r.counts;
    }
    expect(store.shop).toHaveLength(1);
    expect(store.shop?.[0]?.auto).toBe(true);
  });
  it("पिन वाले slot को auto नहीं हटाता; कुल 5 से ज़्यादा नहीं", () => {
    let store = addCustom({}, "shop", "पक्का", "p").store;
    store = togglePin(store, "shop", "p");
    let counts = {};
    for (let q = 0; q < 6; q++) {
      for (let i = 0; i < 3; i++) {
        const r = recordQuery(store, counts, "shop", `सवाल नंबर ${q}`, `a${q}${i}`);
        store = r.store;
        counts = r.counts;
      }
    }
    expect(store.shop?.some((p) => p.id === "p" && p.pinned)).toBe(true);
    expect((store.shop ?? []).length).toBeLessThanOrEqual(MAX_PER_CATEGORY);
  });
});
