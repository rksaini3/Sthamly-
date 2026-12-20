// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { LiveSpeechButton } from "./LiveSpeechButton";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

class FakeRec {
  lang = "";
  continuous = false;
  interimResults = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  start() {}
  stop() {
    this.onend?.();
  }
  abort() {}
}

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
});

describe("LiveSpeechButton", () => {
  it("mic dabane par composer ko listening=true milta hai (lehar aur bhejne ka button ke liye)", () => {
    (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = FakeRec;
    const seen: boolean[] = [];
    const host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <LiveSpeechButton value="" onChange={vi.fn()} onAutoSend={vi.fn()} onError={vi.fn()} onListeningChange={(v) => seen.push(v)} />,
      );
    });
    const btn = host.querySelector("button")!;
    act(() => btn.click());
    expect(seen).toContain(true);
    act(() => btn.click());
    expect(seen[seen.length - 1]).toBe(false);
  });
});
