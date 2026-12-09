// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiDocsPage } from "./ApiDocsPage";

describe("ApiDocsPage", () => {
  it("shows the three optimize endpoints and the free-tier daily limit", () => {
    render(<ApiDocsPage />);
    expect(screen.getByRole("heading", { level: 1, name: /Sthamly Platform/ })).toBeTruthy();
    expect(document.body.textContent).toContain("/v1/optimize/route");
    expect(document.body.textContent).toContain("/v1/optimize/knapsack");
    expect(document.body.textContent).toContain("/v1/optimize/schedule");
    expect(screen.getByText("200")).toBeTruthy();
  });
});
