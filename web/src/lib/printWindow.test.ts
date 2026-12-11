import { describe, expect, it } from "vitest";
import { answerDocument } from "./printWindow";

describe("answerDocument", () => {
  it("title escape karta hai aur A4 print CSS rakhta hai", () => {
    const html = answerDocument("<b>सवाल</b>", "<p>जवाब</p>");
    expect(html).toContain("&lt;b&gt;सवाल&lt;/b&gt;");
    expect(html).toContain("@page { size: A4;");
    expect(html).toContain("<p>जवाब</p>");
    expect(html).not.toContain("<script");
  });
});
