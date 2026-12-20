// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../api/news", () => ({ fetchNews: vi.fn(async () => ({ items: [] })) }));
vi.mock("./SmartPromptBar", () => ({ SmartPromptBar: () => null }));
vi.mock("./FarmerLive", () => ({ FarmerLive: () => null }));
vi.mock("./RolePicker", () => ({
  RolePicker: (props: { onSave: (r: string[]) => void }) => (
    <button type="button" onClick={() => props.onSave(["general", "study"])}>
      मock-picker
    </button>
  ),
}));

import { LangProvider } from "../lib/langContext";
import { RoleDashboard } from "./RoleDashboard";

describe("RoleDashboard: + रोल", () => {
  afterEach(() => cleanup());

  it("dashboard par '+ रोल' dikhta hai aur click se picker khulta hai, save par onSaveRoles chalta hai", () => {
    const onSaveRoles = vi.fn();
    render(
      <LangProvider>
      <RoleDashboard
        active="general"
        roles={["general"]}
        onChangeCategory={() => undefined}
        onPickTool={() => undefined}
        onAskAboutNews={() => undefined}
        onSaveRoles={onSaveRoles}
        getToken={async () => null}
        userId={undefined}
        onSendPrompt={() => undefined}
      />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "+ रोल" }));
    fireEvent.click(screen.getByRole("button", { name: "मock-picker" }));
    expect(onSaveRoles).toHaveBeenCalledWith(["general", "study"]);
  });
});
