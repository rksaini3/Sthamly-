// Sthamly AI web: "कार्ड बनाएँ" sheet. User ke button dabane par hi card banta hai।
// Kuch bhi apne aap post nahi hota: download ya share sirf user ke tap par।

import { useEffect, useState } from "react";
import { renderCardPng, type CardDesign, type CardSpec, type CompletedItem } from "../lib/achievementCard";
import { BottomSheet } from "./BottomSheet";
import "./AchievementCardSheet.css";

interface Props {
  items: CompletedItem[];
  onClose: () => void;
}

const DESIGN_LABEL: Record<CardDesign, string> = {
  professional: "प्रोफ़ेशनल",
  celebration: "उपलब्धि",
};

export function AchievementCardSheet({ items, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [title, setTitle] = useState(items[0]?.title ?? "");
  const [design, setDesign] = useState<CardDesign>("professional");
  const [branding, setBranding] = useState(true);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const item = items[index] ?? items[0];
  const canShareFiles = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Title, design ya branding badle to card dobara banao।
  const itemKind = item?.kind;
  const itemTitle = item?.title ?? "";
  useEffect(() => {
    if (!itemKind) return;
    let cancelled = false;
    const spec: CardSpec = { kind: itemKind, title: title.trim() || itemTitle, design, branding };
    renderCardPng(spec)
      .then((b) => {
        if (!cancelled) {
          setBlob(b);
          setMsg(null);
        }
      })
      .catch(() => {
        if (!cancelled) setMsg("कार्ड नहीं बन सका। फिर से कोशिश करें।");
      });
    return () => {
      cancelled = true;
    };
  }, [itemKind, itemTitle, title, design, branding]);

  // Preview ke liye object URL; purana URL hatate hain।
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (!item) return null;

  function chooseItem(i: number) {
    setIndex(i);
    setTitle(items[i]?.title ?? "");
  }

  function download() {
    if (!blob || !previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `sthamly-${itemKind ?? "card"}-${design}.png`;
    a.click();
  }

  async function share() {
    if (!blob) return;
    const file = new File([blob], `sthamly-${itemKind ?? "card"}.png`, { type: "image/png" });
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) {
      download();
      return;
    }
    try {
      await navigator.share({ files: [file], title: "Sthamly", text: branding ? "sthamly.com" : undefined });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setMsg("शेयर नहीं हो पाया। PNG डाउनलोड कर लें।");
    }
  }

  return (
    <BottomSheet title="कार्ड बनाएँ" onClose={onClose}>
      <div className="ac-wrap">
        {items.length > 1 && (
          <div className="ac-chips" role="group" aria-label="कौन सा काम">
            {items.map((it, i) => (
              <button
                key={`${it.kind}-${i}`}
                type="button"
                className="ac-chip"
                aria-pressed={i === index}
                onClick={() => chooseItem(i)}
              >
                {it.title.length > 28 ? `${it.title.slice(0, 28)}…` : it.title}
              </button>
            ))}
          </div>
        )}

        <label className="ac-field">
          <span>शीर्षक (कार्ड पर यही लिखा जाएगा)</span>
          <input
            type="text"
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <div className="ac-chips" role="group" aria-label="कार्ड का डिज़ाइन">
          {(Object.keys(DESIGN_LABEL) as CardDesign[]).map((d) => (
            <button
              key={d}
              type="button"
              className="ac-chip"
              aria-pressed={design === d}
              onClick={() => setDesign(d)}
            >
              {DESIGN_LABEL[d]}
            </button>
          ))}
        </div>

        <label className="ac-toggle">
          <input type="checkbox" checked={branding} onChange={(e) => setBranding(e.target.checked)} />
          <span>Sthamly ब्रांडिंग दिखाएँ</span>
        </label>

        <div className="ac-preview">
          {previewUrl ? (
            <img src={previewUrl} alt="कार्ड का पूर्वावलोकन" />
          ) : (
            <div className="ac-loading">कार्ड बन रहा है…</div>
          )}
        </div>

        {msg && <p className="ac-msg" role="status">{msg}</p>}

        <div className="ac-actions">
          <button type="button" className="ac-btn ac-btn-primary" onClick={download} disabled={!blob}>
            PNG डाउनलोड
          </button>
          {canShareFiles && (
            <button type="button" className="ac-btn" onClick={() => void share()} disabled={!blob}>
              शेयर करें
            </button>
          )}
        </div>

        <p className="ac-note">
          कार्ड पर सिर्फ़ ऊपर का शीर्षक जाएगा। चैट की बातें या फ़ाइल की सामग्री नहीं। कुछ भी अपने आप पोस्ट नहीं होगा।
        </p>
      </div>
    </BottomSheet>
  );
}
