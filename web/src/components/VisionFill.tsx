// Sthamly AI web: "📷 पर्ची/बिल से भरें (⚡1)". Saaf form pehle khulta hai; ye button sirf chune jaane par photo bhejta hai.
// Foto ka jawab aane par khaane bharte hain, user jaanch kar ke hi save karta hai.

import { useRef, useState, type ChangeEvent } from "react";
import { visionFillForm, type VisionFormId } from "../api/client";
import "./VisionFill.css";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_BYTES = 2 * 1024 * 1024;

interface VisionFillProps {
  form: VisionFormId;
  getAccessToken: () => Promise<string | null>;
  onFields: (fields: Record<string, string | number>) => void;
}

// File ko base64 (bina "data:" prefix) mein badalta hai.
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : "");
    };
    reader.onerror = () => reject(new Error("फ़ोटो नहीं पढ़ी जा सकी।"));
    reader.readAsDataURL(file);
  });
}

export function VisionFillButton({ form, getAccessToken, onFields }: VisionFillProps) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function onPick(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file === undefined) return;
    setNote(null);
    if (!(ACCEPT as readonly string[]).includes(file.type)) {
      setNote("सिर्फ़ JPG, PNG या WebP फ़ोटो चलेगी।");
      return;
    }
    if (file.size > MAX_BYTES) {
      setNote("फ़ोटो 2 MB से छोटी रखें।");
      return;
    }

    setBusy(true);
    try {
      const token = await getAccessToken();
      if (token === null) {
        setNote("पर्ची से भरने के लिए पहले लॉग-इन करें।");
        return;
      }
      const base64 = await readBase64(file);
      const res = await visionFillForm(token, form, {
        mimeType: file.type as (typeof ACCEPT)[number],
        base64,
      });
      if (res.found) {
        onFields(res.fields);
        setNote("फ़ॉर्म भर दिया गया। एक बार जाँच लें।");
      } else {
        setNote(res.message);
      }
    } catch (err) {
      setNote(err instanceof Error ? err.message : "फ़ोटो से भरना नहीं हुआ।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="vision-fill">
      <button
        type="button"
        className="vision-fill-btn"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? "पढ़ रहे हैं…" : "📷 पर्ची/बिल से भरें (⚡ 1 क्रेडिट)"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => void onPick(e)}
      />
      {note !== null && <p className="vision-fill-note" role="status">{note}</p>}
    </div>
  );
}
