// Sthamly AI web: jawab ka social-media share card. Neeche ke "शेयर" se khulta hai।
// 9:16 PNG banta hai; user use download kar sakta hai ya phone ke share sheet se seedha bhej sakta hai।

import { useEffect, useState } from "react";
import { BottomSheet } from "./BottomSheet";
import { nextVariant, pickVariant, renderAnswerCardPng, type CardVariant } from "../lib/answerCard";
import "./AnswerShareSheet.css";

interface Props {
  text: string;
  onClose: () => void;
}

export function AnswerShareSheet({ text, onClose }: Props) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Rang aur layout: har khulne par alag chunta hai, "नया लुक" se badal sakte hain।
  const [variant, setVariant] = useState<CardVariant>(() => pickVariant());

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    renderAnswerCardPng(text, variant)
      .then((b) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(b);
        setBlob(b);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [text, variant]);

  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    blob !== null &&
    navigator.canShare({ files: [new File([blob], "sthamly.png", { type: "image/png" })] });

  function download(): void {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "sthamly-jawab.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function share(): Promise<void> {
    if (!blob) return;
    const file = new File([blob], "sthamly-jawab.png", { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: "Sthamly", text: "sthamly.com" });
      setNote(null);
    } catch (err) {
      // User ne share band kiya: chup rehte hain. Asli error par PNG download de dete hain.
      if (err instanceof DOMException && err.name === "AbortError") return;
      setNote("शेयर नहीं हो सका, PNG डाउनलोड कर लें।");
    }
  }

  return (
    <BottomSheet title="शेयर कार्ड" onClose={onClose}>
      <div className="ash-body">
        {failed && <p className="ash-note">कार्ड नहीं बन सका। थोड़ी देर बाद फिर कोशिश करें।</p>}
        {!failed && !url && <p className="ash-note">कार्ड बन रहा है…</p>}
        {url && <img className="ash-preview" src={url} alt="जवाब का शेयर कार्ड" />}

        {url && (
          <div className="ash-actions">
            <button type="button" className="ash-btn ash-btn--ghost" onClick={() => setVariant((v) => nextVariant(v))}>
              नया लुक
            </button>
            <button type="button" className="ash-btn ash-btn--ghost" onClick={download}>
              PNG डाउनलोड
            </button>
            {canShareFiles && (
              <button type="button" className="ash-btn" onClick={() => void share()}>
                शेयर करें
              </button>
            )}
          </div>
        )}
        {note && <p className="ash-note">{note}</p>}
      </div>
    </BottomSheet>
  );
}
