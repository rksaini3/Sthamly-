// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import { LangProvider } from "../lib/langContext";

vi.mock("../auth/AuthProvider", () => ({
  useAuth: () => ({ status: "signed_out", signInWithGoogle: async () => {} }),
}));

describe("LoginPage", () => {
  it("सिर्फ़ दो रास्ते दिखाता है: Google और ईमेल", () => {
    const { container } = render(
      <LangProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </LangProvider>,
    );
    const buttons = Array.from(container.querySelectorAll("button")).map((b) => b.textContent?.trim());
    // Login screen English mein hai.
    expect(buttons).toEqual(["Continue with Google", "Continue with Email"]);
    expect(container.querySelector("h1")?.textContent).toBe("Sign in to Sthamly");
    expect(container.textContent).not.toMatch(/password|WhatsApp/i);
    expect(container.querySelector(".ns-wrap")).not.toBeNull();
  });
});
