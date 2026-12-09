// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { ForecastTool } from "./ForecastTool";

// Test mein login ki zaroorat nahi: auth ko signed-out maana gaya hai.
vi.mock("../auth/AuthProvider", () => ({
  useAuth: () => ({ status: "signed_out", getAccessToken: async () => null }),
}));

describe("ForecastTool", () => {
  it("उदाहरण पर अनुमान दिखाता है", () => {
    const { container } = render(<ForecastTool />);
    fireEvent.click(container.querySelector("button.pl-primary") as HTMLButtonElement);
    expect(container.textContent).toMatch(/अगले 3 period का अनुमान/);
  });

  it("बहुत कम आँकड़ों पर साफ़ error", () => {
    const { container } = render(<ForecastTool />);
    const box = container.querySelector("textarea") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "5\n6" } });
    fireEvent.click(container.querySelector("button.pl-primary") as HTMLButtonElement);
    expect(container.textContent).toMatch(/कम से कम 4 आँकड़े/);
  });
});
