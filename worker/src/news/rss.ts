// Sthamly AI worker: RSS feed ko chhota karke padhna. Sirf title, link, source, date. Poora lekh kabhi nahi.

export interface NewsItem {
  title: string;
  link: string;
  source: string | null;
  published_at: string | null;
}

const MAX_ITEMS = 8;

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1] ?? "") : null;
}

// Sirf http(s) links. Baaki (javascript:, data:) hata diye jaate hain.
function safeLink(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function safeDate(raw: string | null): string | null {
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

export function parseRss(xml: string): NewsItem[] {
  const out: NewsItem[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/g;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null && out.length < MAX_ITEMS) {
    const block = m[1] ?? "";
    const title = tag(block, "title");
    const link = safeLink(tag(block, "link"));
    if (!title || !link) continue;
    out.push({
      title,
      link,
      source: tag(block, "source"),
      published_at: safeDate(tag(block, "pubDate")),
    });
  }
  return out;
}
