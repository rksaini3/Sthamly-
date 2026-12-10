// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ActionButton, ActionSendContext, parseActionSpec } from "./ActionButton";

// Tool links abhi band hain (TOOLS_ENABLED=false). Yahan logic ki jaanch ke liye chalu maante hain.
vi.mock("../lib/plugins", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/plugins")>();
  return { ...actual, TOOLS_ENABLED: true };
});

describe("parseActionSpec", () => {
  it("sahi JSON se label aur prompt", () => {
    expect(parseActionSpec('{"label":"रूट निकालें","prompt":"अब रूट निकालो"}')).toEqual({
      label: "रूट निकालें",
      prompt: "अब रूट निकालो",
    });
  });
  it("trailing comma wala JSON bhi chal jaata hai", () => {
    expect(parseActionSpec('{"label":"ठीक","prompt":"हाँ",}')).toEqual({ label: "ठीक", prompt: "हाँ" });
  });
  it("label ya prompt na ho to null", () => {
    expect(parseActionSpec('{"label":"ठीक"}')).toBeNull();
    expect(parseActionSpec("bekar")).toBeNull();
  });
});

describe("ActionButton", () => {
  it("click par prompt bhejta hai, aur dobara nahi", () => {
    const send = vi.fn();
    render(
      <ActionSendContext.Provider value={send}>
        <ActionButton raw='{"label":"रूट निकालें","prompt":"अब रूट निकालो"}' />
      </ActionSendContext.Provider>,
    );
    const btn = screen.getByRole("button", { name: "रूट निकालें" });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("अब रूट निकालो");
  });
  it("context na ho to button disabled", () => {
    render(<ActionButton raw='{"label":"ठीक","prompt":"हाँ"}' />);
    expect((screen.getByRole("button", { name: "ठीक" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("tool link wala action button", () => {
  it("sahi tool id ka href maana jaata hai", () => {
    expect(parseActionSpec('{"label":"प्रॉफ़िट कैलकुलेटर खोलें","href":"/plugins?tool=profit"}')).toEqual({
      label: "प्रॉफ़िट कैलकुलेटर खोलें",
      href: "/plugins?tool=profit",
    });
  });
  it("अजनबी या बाहरी href मना है", () => {
    expect(parseActionSpec('{"label":"x","href":"https://evil.example"}')).toBeNull();
    expect(parseActionSpec('{"label":"x","href":"/plugins?tool=nahi"}')).toBeNull();
  });
  it("href वाला बटन link की तरह दिखता है", () => {
    render(<ActionButton raw='{"label":"बिल खोलें","href":"/plugins?tool=bill"}' />);
    const a = screen.getByRole("link", { name: "बिल खोलें" });
    expect(a.getAttribute("href")).toBe("/plugins?tool=bill");
  });
});
