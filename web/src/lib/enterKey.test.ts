// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { prefersEnterNewline } from "./enterKey";

function mockMedia(matches: Record<string, boolean>): void {
  window.matchMedia = ((q: string) => ({ matches: matches[q] ?? false, media: q }) as MediaQueryList) as typeof window.matchMedia;
}

afterEach(() => {
  // @ts-expect-error test cleanup
  delete window.matchMedia;
});

describe("prefersEnterNewline", () => {
  it("phone (sirf touch): Enter nayi line", () => {
    mockMedia({ "(pointer: coarse)": true, "(any-pointer: fine)": false });
    expect(prefersEnterNewline()).toBe(true);
  });
  it("computer (mouse): Enter bhejta hai", () => {
    mockMedia({ "(pointer: coarse)": false, "(any-pointer: fine)": true });
    expect(prefersEnterNewline()).toBe(false);
  });
  it("touch laptop jisme mouse bhi hai: Enter bhejta hai", () => {
    mockMedia({ "(pointer: coarse)": true, "(any-pointer: fine)": true });
    expect(prefersEnterNewline()).toBe(false);
  });
  it("matchMedia na ho to bhejta hai", () => {
    expect(prefersEnterNewline()).toBe(false);
  });
});
