// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { VerdictBadge } from "./VerdictBadge";
import type { VerificationTicket } from "../api/verification";

const base: VerificationTicket = {
  id: "t1",
  question: "q",
  ai_answer: "a",
  status: "answered",
  verdict: "correct",
  expert_note: null,
  deadline_at: "2027-01-01T00:00:00Z",
  answered_at: "2026-12-10T10:00:00Z",
  user_rating: null,
  created_at: "2026-12-10T09:00:00Z",
  expert: { name: "Asha", rating: 4.9 },
};
const noop = async () => null;

describe("VerdictBadge", () => {
  it("awaiting_payment par kuch nahi dikhata", () => {
    const { container } = render(<VerdictBadge ticket={{ ...base, status: "awaiting_payment" }} getAccessToken={noop} onRated={() => {}} />);
    expect(container.textContent).toBe("");
  });
  it("answered par expert ka naam, rating aur rating ke star", () => {
    const { container } = render(<VerdictBadge ticket={base} getAccessToken={noop} onRated={() => {}} />);
    expect(container.textContent).toMatch(/Verified by Asha ⭐ 4\.9 ✅/);
    expect(container.querySelectorAll(".verdict-star").length).toBe(5);
  });
  it("corrected par sudhaar ka note dikhta hai", () => {
    const { container } = render(
      <VerdictBadge ticket={{ ...base, verdict: "corrected", expert_note: "धारा 138 की समय-सीमा 30 दिन है" }} getAccessToken={noop} onRated={() => {}} />,
    );
    expect(container.textContent).toMatch(/सुधार: धारा 138/);
  });
  it("refunded par wapas ka message", () => {
    const { container } = render(<VerdictBadge ticket={{ ...base, status: "refunded" }} getAccessToken={noop} onRated={() => {}} />);
    expect(container.textContent).toMatch(/₹49 वापस/);
  });
});
