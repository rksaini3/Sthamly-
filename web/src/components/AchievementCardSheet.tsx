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

const DESIGNS: CardDesign[] = ["professional", "celebration"];
const DESIGN_LABEL: Record<CardDesign, string> = {
  professional: "प्रोफ़ेशनल",
  celebration: "उपलब्धि",
};

type Blobs = Partial<Record<CardDesign, Blob>>;

export function AchievementCardSheet({ items, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [title, setTitle] = useState(items[0]?.title ?? "");
  const [design, setDesign] = useState<CardDesign>("professional");
  const [branding, setBranding] = useState(true);
  const [blobs, setBlobs] = useState<Blobs>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const item = items[index] ?? items[0];
  const itemKind = item?.kind;
  const itemTitle = item?.title ?? "";
  const canShareFiles = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Title, branding ya kaam badle to dono design dobara banao।
  useEffect(() => {
    if (!itemKind) return;
    let cancelled = false;
    const base = title.trim() || itemTitle;
    Promise.all(
      DESIGNS.map((d) => {
        const spec: CardSpec = { kind: itemKind, title: base, design: d, branding };
        return renderCardPng(spec).then((b) => [d, b] as const);
      }),
    )
      .then((pairs) => {
        if (cancelled) return;
        setBlobs(Object.fromEntries(pairs) as Blobs);
        setMsg(null);
      })
      .catch(() => {
        if (!cancelled) setMsg("कार्ड नहीं बन सका। फिर से कोशिश करें।");
      });
    return () => {
      cancelled = true;
    };
  }, [itemKind, itemTitle, title, branding]);

  // Chuna hua design ka preview; purana URL hatate hain।
  const selectedBlob = blobs[design];
  useEffect(() => {
    if (!selectedBlob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedBlob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedBlob]);

  if (!item) return null;

  function chooseItem(i: number) {
    setIndex(i);
    setTitle(items[i]?.title ?? "");
  }

  function saveBlob(d: CardDesign) {
    const b = blobs[d];
    if (!b) return;
    const url = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sthamly-${itemKind ?? "card"}-${d}.png`;
    a.click();
    // Download shuru hone ke baad hi URL hatao।
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // Dono design ek hi tap par: dono click ek hi gesture mein hote hain, taaki browser dono allow kare।
  function downloadBoth() {
    saveBlob("professional");
    saveBlob("celebration");
  }

  async function share() {
    const b = blobs[design];
    if (!b) return;
    const file = new File([b], `sthamly-${itemKind ?? "card"}-${design}.png`, { type: "image/png" });
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) {
      saveBlob(design);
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
          <input type="text" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </label>

        <div className="ac-chips" role="group" aria-label="कार्ड का डिज़ाइन">
          {DESIGNS.map((d) => (
            <button key={d} type="button" className="ac-chip" aria-pressed={design === d} onClick={() => setDesign(d)}>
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
          <button type="button" className="ac-btn ac-btn-primary" onClick={() => saveBlob(design)} disabled={!selectedBlob}>
            PNG डाउनलोड
          </button>
          <button
            type="button"
            className="ac-btn"
            onClick={downloadBoth}
            disabled={!blobs.professional || !blobs.celebration}
          >
            दोनों डिज़ाइन डाउनलोड
          </button>
          {canShareFiles && (
            <button type="button" className="ac-btn" onClick={() => void share()} disabled={!selectedBlob}>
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
