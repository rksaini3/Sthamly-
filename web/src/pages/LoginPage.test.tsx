// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "./LoginPage";

vi.mock("../auth/AuthProvider", () => ({
  useAuth: () => ({ status: "signed_out", signInWithGoogle: async () => {} }),
}));

describe("LoginPage", () => {
  it("सिर्फ़ दो रास्ते दिखाता है: Google और ईमेल", () => {
    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );
    const buttons = Array.from(container.querySelectorAll("button")).map((b) => b.textContent?.trim());
    expect(buttons).toEqual(["Google से जारी रखें", "ईमेल से जारी रखें"]);
    expect(container.textContent).not.toMatch(/पासवर्ड|WhatsApp/);
  });
});
