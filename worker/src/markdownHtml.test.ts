import { describe, expect, it } from "vitest";
import { markdownToHtml } from "./markdownHtml";

describe("markdownToHtml", () => {
  it("shirshak, bullet aur bold badalta hai", () => {
    const html = markdownToHtml("# शीर्षक\n\n- **पहला** बिंदु\n- दूसरा\n\nसाधारण पैराग्राफ।", "t");
    expect(html).toContain("<h1>शीर्षक</h1>");
    expect(html).toContain("<li><strong>पहला</strong> बिंदु</li>");
    expect(html).toContain("<p>साधारण पैराग्राफ।</p>");
  });

  it("pipe table badalta hai", () => {
    const html = markdownToHtml("| इकाई | अंक |\n|---|---|\n| 1 | 20 |", "t");
    expect(html).toContain("<th>इकाई</th>");
    expect(html).toContain("<td>20</td>");
  });

  it("HTML escape karta hai, script nahi chalta", () => {
    const html = markdownToHtml("<script>alert(1)</script>", "t");
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });

  it("A4 print CSS rakhta hai", () => {
    expect(markdownToHtml("x", "t")).toContain("@page{size:A4");
  });
});
