import { describe, expect, it } from "vitest";
import { parseRss } from "../src/news/rss";

const xml = `<?xml version="1.0"?><rss><channel>
<item><title><![CDATA[मंडी में आलू का भाव बढ़ा &amp; सस्ता]]></title><link>https://news.example/a?x=1&amp;y=2</link><pubDate>Thu, 03 Dec 2026 06:00:00 GMT</pubDate><source url="https://x.example">Example News</source></item>
<item><title>Bad link</title><link>javascript:alert(1)</link></item>
<item><title>Second</title><link>https://news.example/b</link><pubDate>not a date</pubDate></item>
</channel></rss>`;

describe("RSS parser", () => {
  it("title, link, source, date nikalta hai; khatarnak link aur bina title/link wale hata deta hai", () => {
    const items = parseRss(xml);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      title: "मंडी में आलू का भाव बढ़ा & सस्ता",
      link: "https://news.example/a?x=1&y=2",
      source: "Example News",
      published_at: "2026-12-03T06:00:00.000Z",
    });
    expect(items[1]).toMatchObject({ title: "Second", published_at: null });
  });

  it("8 se zyada item nahi", () => {
    const many = Array.from({ length: 12 }, (_, i) => `<item><title>t${i}</title><link>https://n.example/${i}</link></item>`).join("");
    expect(parseRss(`<rss>${many}</rss>`)).toHaveLength(8);
  });
});
