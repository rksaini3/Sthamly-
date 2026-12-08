// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ActionButton, ActionSendContext, parseActionSpec } from "./ActionButton";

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
