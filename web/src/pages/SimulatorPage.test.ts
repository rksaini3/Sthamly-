import { describe, expect, it } from "vitest";
import { parseVoiceCommand } from "./SimulatorPage";

describe("parseVoiceCommand", () => {
  it("gate ko qubit ke saath samjhta hai", () => {
    expect(parseVoiceCommand("A पर H")).toEqual({ kind: "gate", name: "H", qs: [0] });
    expect(parseVoiceCommand("बी पर X लगाओ")).toEqual({ kind: "gate", name: "X", qs: [1] });
    expect(parseVoiceCommand("दोनों पर Z")).toEqual({ kind: "gate", name: "Z", qs: [0, 1] });
  });

  it("CNOT ka control pehle bole gaye qubit se tay hota hai", () => {
    expect(parseVoiceCommand("A से B CNOT")).toEqual({ kind: "cnot", c: 0, t: 1 });
    expect(parseVoiceCommand("B से A cnot")).toEqual({ kind: "cnot", c: 1, t: 0 });
  });

  it("measure, reset, bell aur status", () => {
    expect(parseVoiceCommand("measure करो")).toEqual({ kind: "measure" });
    expect(parseVoiceCommand("रीसेट")).toEqual({ kind: "reset" });
    expect(parseVoiceCommand("Bell state बनाओ")).toEqual({ kind: "bell" });
    expect(parseVoiceCommand("अवस्था बताओ")).toEqual({ kind: "status" });
  });

  it("samajh na aaye to null", () => {
    expect(parseVoiceCommand("मौसम कैसा है")).toBeNull();
    expect(parseVoiceCommand("   ")).toBeNull();
    expect(parseVoiceCommand("A से CNOT")).toBeNull();
  });
});
