// Sthamly AI web: chhota aur surakshit markdown parser (jawab ke text ke liye).
// Bahar ka HTML kabhi nahi banta: output sirf data hai, React use elements mein badalta hai.
// Adhoora text (stream ke beech) bhi bina toote dikhta hai: band na hua ** ya ` seedha text rehta hai.

export type Inline =
  | { t: "text"; v: string }
  | { t: "b"; c: Inline[] }
  | { t: "i"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "a"; href: string; c: Inline[] }
  // Formula: $...$ (inline) ya $$...$$ (display). Render KaTeX se hota hai (lib/mathRender.ts).
  | { t: "math"; v: string; display: boolean };

export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "h"; level: 1 | 2 | 3; c: Inline[] }
  | { t: "ul"; items: Inline[][] }
  | { t: "ol"; items: Inline[][] }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] }
  | { t: "code"; v: string; lang?: string }
  | { t: "img"; src: string; alt: string };

// Banai website ka id, agar link /api/app/<uuid> ho. Warna null.
// Banaya hua presentation ka link (/api/slide/<id>): naye tab mein khulta hai.
export function slideViewId(href: string): string | null {
  const m = /^\/api\/slide\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(href);
  return m ? (m[1] ?? null) : null;
}

export function appViewId(href: string): string | null {
  const m = /^\/api\/app\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(href);
  return m ? (m[1] ?? null) : null;
}

// Sirf http aur https links. javascript: jaise koi bhi aur protocol link nahi banta.
export function safeHref(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

interface Pattern {
  re: RegExp;
  build: (m: RegExpExecArray) => Inline | null;
}

const PATTERNS: Pattern[] = [
  { re: /`([^`\n]+)`/, build: (m) => ({ t: "code", v: m[1] ?? "" }) },
  {
    re: /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|\/api\/app\/[0-9a-f-]{36}|\/api\/slide\/[0-9a-f-]{36})\)/i,
    build: (m) => {
      const raw = m[2] ?? "";
      // Banai hui website ka apna link (/api/app/<id>): live preview ke liye, bina host ke.
      if (appViewId(raw) !== null) return { t: "a", href: raw, c: parseInline(m[1] ?? "") };
      if (slideViewId(raw) !== null) return { t: "a", href: raw, c: parseInline(m[1] ?? "") };
      const href = safeHref(raw);
      return href === null ? null : { t: "a", href, c: parseInline(m[1] ?? "") };
    },
  },
  { re: /\*\*(\S(?:[^\n]*?\S)?)\*\*/, build: (m) => ({ t: "b", c: parseInline(m[1] ?? "") }) },
  {
    re: /(?<![*\w])\*(\S(?:[^*\n]*?\S)?)\*(?![*\w])/,
    build: (m) => ({ t: "i", c: parseInline(m[1] ?? "") }),
  },
  // Display formula pehle, phir inline. Keemat (jaise $10 aur $20) formula nahi banti: band $ ke baad digit ya $ ho to nahi.
  { re: /\$\$([^$\n]+?)\$\$/, build: (m) => ({ t: "math", v: (m[1] ?? "").trim(), display: true }) },
  {
    re: /(?<![\\$\w])\$(?!\s)([^$\n]*?[^\s$])\$(?![\d$\w])/,
    build: (m) => ({ t: "math", v: m[1] ?? "", display: false }),
  },
  {
    re: /https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"]/,
    build: (m) => {
      const href = safeHref(m[0]);
      return href === null ? null : { t: "a", href, c: [{ t: "text", v: m[0] }] };
    },
  },
];

// Bachha hua ** (jo kisi jodi se na mile) text mein nahi dikhta: wo sirf formatting ka nishan tha.
function plain(v: string): string {
  return v.replace(/\*\*/g, "");
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;

  while (rest.length > 0) {
    let best: { index: number; length: number; node: Inline } | null = null;

    for (const p of PATTERNS) {
      const m = p.re.exec(rest);
      if (m === null) continue;
      if (best !== null && m.index >= best.index) continue;
      const node = p.build(m);
      if (node === null) continue;
      best = { index: m.index, length: m[0].length, node };
    }

    if (best === null) {
      out.push({ t: "text", v: plain(rest) });
      break;
    }
    if (best.index > 0) out.push({ t: "text", v: plain(rest.slice(0, best.index)) });
    out.push(best.node);
    rest = rest.slice(best.index + best.length);
  }

  return out;
}

// #### se ###### tak bhi heading dikhte hain (h3 jaisa), warna literal #### dikhta tha.
const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.*)$/;
const UL_RE = /^\s*[-*•]\s+(.*)$/;
const OL_RE = /^\s*\d{1,3}[.)]\s+(.*)$/;
const FENCE_RE = /^\s*```/;
// Fence ke saath bhasha ka naam: ```ts, ```python. Khaali ho to lang nahi jodte.
const FENCE_LANG_RE = /^\s*```\s*([\w+#.-]*)/;
// Poori line ek tasveer ho: ![alt](https://...). Sirf http/https; baaki safeHref se bahar.
const IMAGE_LINE_RE = /^\s*!\[([^\]\n]*)\]\((https?:\/\/[^\s)]+|\/api\/create\/[0-9a-f-]{36}\/image)\)\s*$/i;
// Table: 'a | b' line ke baad '--- | ---' separator line.
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function isTableStart(line: string, next: string | undefined): boolean {
  return line.includes("|") && next !== undefined && TABLE_SEP_RE.test(next) && next.includes("-");
}

// Cell banant: bahri | hatao, phir '|' par baanto.
function splitRow(line: string): Inline[][] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map((cell) => parseInline(cell.trim()));
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    if (FENCE_RE.test(line)) {
      const lang = (FENCE_LANG_RE.exec(line)?.[1] ?? "").trim();
      const body: string[] = [];
      i += 1;
      // Fence band na hua ho (stream beech mein) to aakhir tak code maana jaata hai.
      while (i < lines.length && !FENCE_RE.test(lines[i] ?? "")) {
        body.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      blocks.push(lang ? { t: "code", v: body.join("\n"), lang } : { t: "code", v: body.join("\n") });
      continue;
    }

    if (isTableStart(line, lines[i + 1])) {
      const head = splitRow(line);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length) {
        const row = lines[i] ?? "";
        if (row.trim() === "" || !row.includes("|")) break;
        rows.push(splitRow(row));
        i += 1;
      }
      blocks.push({ t: "table", head, rows });
      continue;
    }

    const image = IMAGE_LINE_RE.exec(line);
    if (image) {
      const raw = image[2] ?? "";
      const src = raw.startsWith("/") ? raw : safeHref(raw);
      if (src !== null) blocks.push({ t: "img", src, alt: image[1] ?? "" });
      i += 1;
      continue;
    }

    const heading = HEADING_RE.exec(line);
    if (heading) {
      const level = Math.min(3, (heading[1] ?? "#").length) as 1 | 2 | 3;
      blocks.push({ t: "h", level, c: parseInline(heading[2] ?? "") });
      i += 1;
      continue;
    }

    if (UL_RE.test(line) || OL_RE.test(line)) {
      const ordered = OL_RE.test(line) && !UL_RE.test(line);
      const re = ordered ? OL_RE : UL_RE;
      const items: Inline[][] = [];
      while (i < lines.length) {
        const m = re.exec(lines[i] ?? "");
        if (m === null) break;
        items.push(parseInline(m[1] ?? ""));
        i += 1;
      }
      blocks.push(ordered ? { t: "ol", items } : { t: "ul", items });
      continue;
    }

    // Paragraph: agli khaali line, heading, list ya code tak ki lines.
    const para: string[] = [];
    while (i < lines.length) {
      const l = lines[i] ?? "";
      if (l.trim() === "" || FENCE_RE.test(l) || HEADING_RE.test(l) || UL_RE.test(l) || OL_RE.test(l)) break;
      if (isTableStart(l, lines[i + 1])) break;
      if (IMAGE_LINE_RE.test(l)) break;
      para.push(l);
      i += 1;
    }
    blocks.push({ t: "p", c: parseInline(para.join("\n")) });
  }

  return blocks;
}