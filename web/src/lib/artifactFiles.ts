// Sthamly AI web: HTML artifact ko alag files mein todna (index.html, styles.css, script.js) aur ZIP banana.
// Sab browser mein; koi server call nahi.
import JSZip from "jszip";

export interface ProjectFiles {
  [path: string]: string;
}

// Pehla <style> aur har inline <script> (JSON wale ko chhodkar) bahar nikal kar file link karte hain.
export function splitHtmlFiles(html: string): ProjectFiles {
  let css = "";
  let js = "";
  let out = html.replace(/<style>([\s\S]*?)<\/style>/i, (_m, body: string) => {
    css += body.trim() + "\n";
    return '<link rel="stylesheet" href="styles.css">';
  });
  out = out.replace(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi, (match, attrs: string | undefined, body: string) => {
    if (attrs && /type\s*=\s*["']application\/json["']/i.test(attrs)) return match;
    if (attrs && /\ssrc=/i.test(attrs)) return match;
    js += body.trim() + "\n";
    return "";
  });
  const files: ProjectFiles = { "index.html": out };
  if (css.trim()) files["styles.css"] = css;
  if (js.trim()) files["script.js"] = js;
  return files;
}

export function safeFolder(name: string): string {
  const base = name.replace(/[^\p{L}\p{N} _-]+/gu, " ").trim().slice(0, 60);
  return base || "artifact";
}

export async function zipBlob(files: Record<string, string | Blob>): Promise<Blob> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) zip.file(path, content);
  return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
}

export interface ChatArtifact {
  title: string;
  code: string;
}

// Chat ke assistant jawab mein ```html blocks = artifacts.
export function collectChatArtifacts(messages: ReadonlyArray<{ role: string; content: string }>): ChatArtifact[] {
  const out: ChatArtifact[] = [];
  for (const m of messages) {
    if (m.role !== "assistant") continue;
    for (const match of m.content.matchAll(/```html\s*\n([\s\S]*?)```/g)) {
      const code = (match[1] ?? "").trim();
      if (!code) continue;
      const t = /<title>([^<]{1,200})<\/title>/i.exec(code);
      out.push({ title: t?.[1]?.trim() || `आर्टिफ़ैक्ट ${out.length + 1}`, code });
    }
  }
  return out;
}

// Sab artifacts ek ZIP mein: har artifact ka ek folder (index.html, styles.css, script.js).
export async function allArtifactsZip(items: ChatArtifact[]): Promise<Blob> {
  const files: Record<string, string> = {};
  const used = new Set<string>();
  items.forEach((item, i) => {
    let folder = safeFolder(item.title);
    if (used.has(folder)) folder = `${folder} ${i + 1}`;
    used.add(folder);
    for (const [path, body] of Object.entries(splitHtmlFiles(item.code))) {
      files[`${folder}/${path}`] = body;
    }
  });
  return zipBlob(files);
}
