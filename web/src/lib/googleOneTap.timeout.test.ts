import { describe, expect, it, vi, afterEach } from "vitest";
import { withTimeout } from "./googleOneTap";

afterEach(() => {
  vi.useRealTimers();
});

describe("withTimeout", () => {
  it("time se pehle jawab aaye to wahi lautata hai", async () => {
    await expect(withTimeout(Promise.resolve("ok"), 1000)).resolves.toBe("ok");
  });

  it("samay nikle to reject karta hai (redirect raasta chalne ke liye)", async () => {
    vi.useFakeTimers();
    const never = new Promise<string>(() => {});
    const p = withTimeout(never, 4000);
    vi.advanceTimersByTime(4000);
    await expect(p).rejects.toThrow("timeout");
  });
});
