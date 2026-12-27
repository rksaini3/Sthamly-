// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import { LangProvider } from "../lib/langContext";

const signInWithGoogle = vi.fn(async (_viaPage?: boolean) => "cancelled");

vi.mock("../auth/AuthProvider", () => ({
  useAuth: () => ({ status: "signed_out", signInWithGoogle }),
}));

afterEach(cleanup);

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

  it("sheet band ho to apne-aap redirect nahi, sirf link dikhta hai", async () => {
    const view = render(
      <LangProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </LangProvider>,
    );
    fireEvent.click(view.getByRole("button", { name: "Continue with Google" }));
    const link = await view.findByRole("button", { name: /Open Google sign-in page/ });
    expect(signInWithGoogle.mock.calls).toEqual([[false]]);
    fireEvent.click(link);
    expect(signInWithGoogle).toHaveBeenLastCalledWith(true);
  });
});
