import { describe, expect, it } from "vitest";
import { withPrintHelper } from "./app-view";

describe("withPrintHelper", () => {
  it("</body> se pehle print helper jodta hai", () => {
    const out = withPrintHelper("<html><body><p>x</p></body></html>");
    expect(out.indexOf("window.print")).toBeGreaterThan(-1);
    expect(out.indexOf("window.print")).toBeLessThan(out.indexOf("</body>"));
  });
  it("</body> na ho to aakhir mein jodta hai", () => {
    expect(withPrintHelper("<p>x</p>").endsWith("</script>")).toBe(true);
  });
});
