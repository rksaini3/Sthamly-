// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { SitelinkPage } from "./SitelinkPage";
import { ABOUT_EN, BUSINESS_EN, CREATE_AGENT_EN, EXPLORE_AGENTS_EN, HOW_IT_WORKS_EN, PRICING_EN } from "./marketingContent";

function html(path: string, content: Parameters<typeof SitelinkPage>[0]["content"]) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <SitelinkPage content={content} />
    </MemoryRouter>,
  );
}

describe("marketing pages", () => {
  it("har page apna h1 dikhata hai aur baaki 5 pages ke links", () => {
    const pages: Array<[string, Parameters<typeof SitelinkPage>[0]["content"]]> = [
      ["/en/create-ai-agent", CREATE_AGENT_EN],
      ["/en/explore-ai-agents", EXPLORE_AGENTS_EN],
      ["/en/how-it-works", HOW_IT_WORKS_EN],
      ["/en/ai-agents-for-business", BUSINESS_EN],
      ["/en/pricing", PRICING_EN],
      ["/en/about", ABOUT_EN],
    ];
    for (const [path, content] of pages) {
      const out = html(path, content);
      expect(out).toContain(`<h1>${content.h1.replace("&", "&amp;")}</h1>`);
      const start = out.indexOf('aria-label="More about Sthamly"');
      const nav = out.slice(start, out.indexOf("</nav>", start));
      expect(nav).not.toContain(`href="${path}"`);
      expect((nav.match(/href="\/en\//g) ?? []).length).toBe(5);
    }
  });

  it("pricing mein asli plan ki keemat aur list dikhti hai", () => {
    const out = html("/en/pricing", PRICING_EN);
    expect(out).toContain("Basic · ₹299 a month");
    expect(out).toContain("Pro · ₹499 a month");
    expect(out).toContain("Super · ₹1,499 a month");
    expect(out).toContain("<li>");
  });
});
