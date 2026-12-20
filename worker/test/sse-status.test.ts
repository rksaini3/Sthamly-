// SSE "status" event sahi format mein likha jaata hai (client ise padhta hai).
import { describe, expect, it } from "vitest";
import { encodeEvent } from "../src/sse";

describe("encodeEvent status", () => {
  it("status event ka format event + data line", () => {
    const text = new TextDecoder().decode(encodeEvent({ event: "status", data: { stage: "searching" } }));
    expect(text).toBe('event: status\ndata: {"stage":"searching"}\n\n');
  });
});
