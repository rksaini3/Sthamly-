// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppErrorBoundary, isChunkLoadError } from "./AppErrorBoundary";

function Boom({ error }: { error: Error }): never {
  throw error;
}

describe("isChunkLoadError", () => {
  it("dynamic import ki galti pehchanta hai", () => {
    expect(isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: https://x/a.js"))).toBe(true);
    expect(isChunkLoadError(new Error("Importing a module script failed."))).toBe(true);
  });
  it("aam galti ko chunk nahi maanta", () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined"))).toBe(false);
  });
});

describe("AppErrorBoundary", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("aam galti par fallback aur galti ka naam dikhata hai", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <AppErrorBoundary>
        <Boom error={new TypeError("boom")} />
      </AppErrorBoundary>,
    );
    expect(screen.getByText("Sthamly अभी नहीं खुल पाया")).toBeTruthy();
    expect(screen.getByText("गड़बड़ी: TypeError")).toBeTruthy();
    expect(screen.getByText(/पुराना सेव डेटा/)).toBeTruthy();
  });

  it("chunk galti par alag sandesh dikhata hai", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <AppErrorBoundary>
        <Boom error={new TypeError("Failed to fetch dynamically imported module: x")} />
      </AppErrorBoundary>,
    );
    expect(screen.getByText(/नया वर्शन आया है/)).toBeTruthy();
  });
});
