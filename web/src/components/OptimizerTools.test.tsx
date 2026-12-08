// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { KnapsackTool, RouteTool, ScheduleTool } from "./OptimizerTools";

afterEach(cleanup);

describe("RouteTool", () => {
  it("default stops par button dabane se rasta aur kul doori dikhti hai", () => {
    render(<RouteTool />);
    fireEvent.click(screen.getByRole("button", { name: "रूट निकालें" }));
    expect(screen.getByText(/सबसे छोटा रास्ता:/)).toBeTruthy();
    expect(screen.getByText(/कुल दूरी:/)).toBeTruthy();
  });

  it("galat input par error dikhta hai aur result nahi", () => {
    render(<RouteTool />);
    fireEvent.change(screen.getByLabelText(/स्टॉप/), { target: { value: "abc, x, y" } });
    fireEvent.click(screen.getByRole("button", { name: "रूट निकालें" }));
    expect(screen.getByText(/x और y अंक होने चाहिए/)).toBeTruthy();
    expect(screen.queryByText(/कुल दूरी:/)).toBeNull();
  });
});

describe("KnapsackTool", () => {
  it("default budget par chune gaye aitem aur kul kimat dikhti hai", () => {
    render(<KnapsackTool />);
    fireEvent.click(screen.getByRole("button", { name: "सबसे अच्छा चुनाव" }));
    expect(screen.getByText(/इस बजट में ये सामान लें:/)).toBeTruthy();
    expect(screen.getByText(/कुल खर्च:/)).toBeTruthy();
  });

  it("budget galat ho to error", () => {
    render(<KnapsackTool />);
    fireEvent.change(screen.getByLabelText(/बजट/), { target: { value: "-5" } });
    fireEvent.click(screen.getByRole("button", { name: "सबसे अच्छा चुनाव" }));
    expect(screen.getByText(/बजट 0 से/)).toBeTruthy();
  });
});

describe("ScheduleTool", () => {
  it("default kaam par kul samay aur pehle tareeke se tulna dikhti hai", () => {
    render(<ScheduleTool />);
    fireEvent.click(screen.getByRole("button", { name: "शेड्यूल बनाएँ" }));
    expect(screen.getByText(/सबसे छोटा कुल समय:/)).toBeTruthy();
    expect(screen.getByText(/पहले वाले तरीके से:/)).toBeTruthy();
  });

  it("galat chran par error", () => {
    render(<ScheduleTool />);
    fireEvent.change(screen.getByLabelText(/काम/), { target: { value: "2-5" } });
    fireEvent.click(screen.getByRole("button", { name: "शेड्यूल बनाएँ" }));
    expect(screen.getByText(/जैसे 2:5 लिखें/)).toBeTruthy();
  });
});
