// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  listApps: vi.fn(),
  listConnectedApps: vi.fn(),
  disconnectApp: vi.fn(),
  connectApp: vi.fn(),
}));

vi.mock("../api/apps", () => api);
vi.mock("../api/customTools", () => ({ listCustomTools: vi.fn(async () => ({ tools: [] })) }));
// getAccessToken ek hi reference rakhna zaroori hai, warna effects har render par dobara chalte hain।
const auth = vi.hoisted(() => ({ getAccessToken: async () => "tok" }));
vi.mock("../auth/AuthProvider", () => ({ useAuth: () => auth }));
vi.mock("../components/AppLogo", () => ({ AppLogo: () => null }));

import { MemoryRouter } from "react-router-dom";
import { AppsPage } from "./AppsPage";

const renderPage = () => render(<MemoryRouter><AppsPage /></MemoryRouter>);

const gmail = { slug: "gmail", name: "Gmail", logo: null, categories: [], featured: true, composioManaged: true };

describe("AppsPage: connected app hatana", () => {
  beforeEach(() => {
    api.listApps.mockResolvedValue({ items: [gmail], nextCursor: null, configured: true });
    api.listConnectedApps.mockResolvedValue({ toolkits: ["gmail"], configured: true });
    api.disconnectApp.mockResolvedValue({ ok: true, removed: 1 });
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("'हटाएँ' pehle pakka karwata hai, phir hatata hai", async () => {
    renderPage();
    const remove = await screen.findByRole("button", { name: "हटाएँ" });
    fireEvent.click(remove);

    const confirm = screen.getByRole("button", { name: "हाँ, हटाएँ" });
    expect(api.disconnectApp).not.toHaveBeenCalled();

    fireEvent.click(confirm);
    await waitFor(() => expect(api.disconnectApp).toHaveBeenCalledWith("tok", "gmail"));
    expect(await screen.findByText("ऐप हटा दिया गया।")).toBeTruthy();
  });

  it("'रद्द' dabane par kuch nahi hota", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "हटाएँ" }));
    fireEvent.click(screen.getByRole("button", { name: "रद्द" }));
    expect(api.disconnectApp).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "हटाएँ" })).toBeTruthy();
  });
});
