import { describe, expect, it } from "vitest";
import { createStreamPacer, tokenize, tokensForBacklog } from "./streamPacer";

// Test mein schedule ko haath se chalate hain.
function harness(hidden = false) {
  const emitted: string[] = [];
  const pending: Array<() => void> = [];
  const pacer = createStreamPacer((t) => emitted.push(t), {
    schedule: (fn) => pending.push(fn),
    isHidden: () => hidden,
  });
  const runAll = () => {
    while (pending.length > 0) pending.shift()?.();
  };
  return { pacer, emitted, pending, runAll };
}

describe("tokenize", () => {
  it("shabd ke pichhe ka space ya newline usi token mein rehta hai", () => {
    expect(tokenize("नमस्ते दुनिया\nआप कैसे")).toEqual(["नमस्ते ", "दुनिया\n", "आप ", "कैसे"]);
  });
  it("khaali string par khaali list", () => {
    expect(tokenize("")).toEqual([]);
  });
});

describe("tokensForBacklog", () => {
  it("bakaya badhne par zyada tokens ek saath", () => {
    expect(tokensForBacklog(5)).toBe(1);
    expect(tokensForBacklog(30)).toBe(3);
    expect(tokensForBacklog(100)).toBe(25);
  });
});

describe("createStreamPacer", () => {
  it("shabd-dar-shabd dikhata hai, har step par ek shabd", () => {
    const { pacer, emitted, runAll } = harness();
    pacer.push("एक दो तीन");
    expect(emitted).toEqual([]);
    runAll();
    expect(emitted).toEqual(["एक ", "दो ", "तीन"]);
  });

  it("alag-alag tukde jodne par pura text sahi kram mein bane", () => {
    const { pacer, emitted, runAll } = harness();
    pacer.push("Hello wor");
    pacer.push("ld. Kaise ho");
    runAll();
    expect(emitted.join("")).toBe("Hello world. Kaise ho");
  });

  it("flush bacha hua sab ek saath dikhata hai", () => {
    const { pacer, emitted } = harness();
    pacer.push("a b c d");
    pacer.flush();
    expect(emitted).toEqual(["a b c d"]);
  });

  it("tab chhupi ho to step par bhi poora text dikhta hai", () => {
    const { pacer, emitted, runAll } = harness(true);
    pacer.push("x y z");
    runAll();
    expect(emitted).toEqual(["x y z"]);
  });

  it("khaali tukda kuch nahi karta", () => {
    const { pacer, emitted, pending } = harness();
    pacer.push("");
    expect(pending.length).toBe(0);
    expect(emitted).toEqual([]);
  });

  it("drain bakaya khatam hone par resolve hota hai", async () => {
    const { pacer, emitted, runAll } = harness();
    pacer.push("a b c");
    let done = false;
    void pacer.drain().then(() => {
      done = true;
    });
    expect(done).toBe(false);
    runAll();
    await Promise.resolve();
    await Promise.resolve();
    expect(done).toBe(true);
    expect(emitted.join("")).toBe("a b c");
  });
});
