import { describe, expect, it } from "vitest";
import { upsertStep, type ChatStep } from "./chatSteps";

describe("upsertStep", () => {
  it("naya step aakhir mein jodta hai, idx ke hisaab se", () => {
    const first: ChatStep = { idx: 0, kind: "image", title: "पहला", phase: "start" };
    const second: ChatStep = { idx: 1, kind: "doc", title: "दूसरा", phase: "start" };
    expect(upsertStep([second], first).map((s) => s.idx)).toEqual([0, 1]);
  });

  it("same idx ka phase badalta hai, dobara nahi jodta", () => {
    const start: ChatStep = { idx: 0, kind: "image", title: "पहला", phase: "start" };
    const done = upsertStep([start], { ...start, phase: "done" });
    expect(done).toHaveLength(1);
    expect(done[0]?.phase).toBe("done");
  });

  it("purana array nahi badalta", () => {
    const start: ChatStep = { idx: 0, kind: "image", title: "पहला", phase: "start" };
    const before = [start];
    upsertStep(before, { ...start, phase: "failed" });
    expect(before[0]?.phase).toBe("start");
  });
});
