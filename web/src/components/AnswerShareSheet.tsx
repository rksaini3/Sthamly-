// Sthamly AI web: jawab ka social-media share card. Neeche ke "शेयर" se khulta hai।
// 9:16 PNG banta hai; user download kar sakta hai, phone ke share sheet se bhej sakta hai, aur caption copy kar sakta hai।
// "नया लुक": pehle kuch baar random, phir AI se design suzav (login ho to)। Footer par referral link।

import { useEffect, useState } from "react";
import { BottomSheet } from "./BottomSheet";
import {
  buildCaption,
  nextVariant,
  pickVariant,
  renderAnswerCardPng,
  variantFromStyle,
  type CardVariant,
} from "../lib/answerCard";
import { getReferral } from "../api/billing";
import { chooseShareStyle } from "../api/shareStyle";
import { useAuth } from "../auth/AuthProvider";
import "./AnswerShareSheet.css";

interface Props {
  text: string;
  onClose: () => void;
}

const DEFAULT_LINK = "sthamly.com";

// Chhote line icons (SVG path). Text ki jagah icon, taaki sheet mein jagah kam le।
const ICON = {
  share: "M18 8a3 3 0 1 0-3-3 3 3 0 0 0 3 3zM6 15a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm12 7a3 3 0 1 0-3-3 3 3 0 0 0 3 3zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  refresh: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
  copy: "M9 9h11v11H9zM5 15V5h10",
  download: "M12 4v11m0 0l-4-4m4 4l4-4M5 20h14",
};

function IconSvg({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
// Itni baar "नया लुक" dabane ke baad AI se suzav lete hain।
const AI_AFTER_RESTYLES = 3;

export function AnswerShareSheet({ text, onClose }: Props) {
  const { getAccessToken } = useAuth();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [variant, setVariant] = useState<CardVariant>(() => pickVariant());
  const [hook, setHook] = useState("");
  const [restyles, setRestyles] = useState(0);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string>(DEFAULT_LINK);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const info = await getReferral(token);
        if (!cancelled && info.link) setLink(info.link.replace(/^https?:\/\//, ""));
      } catch {
        // Referral na mile to default link hi chalega
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    renderAnswerCardPng(text, variant, { footer: link, hook })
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
  }, [text, variant, link, hook]);

  async function restyle(): Promise<void> {
    if (busy) return;
    const count = restyles + 1;
    setRestyles(count);
    if (count >= AI_AFTER_RESTYLES) {
      setBusy(true);
      try {
        const token = await getAccessToken();
        if (token) {
          const res = await chooseShareStyle(token, text);
          if (res.style) {
            setVariant((v) => variantFromStyle(res.style!, v));
            setHook(res.style.hook);
            setBusy(false);
            return;
          }
        }
      } catch {
        // AI na chale to random look hi dikhayenge
      }
      setBusy(false);
    }
    setHook("");
    setVariant((v) => nextVariant(v));
  }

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
      await navigator.share({ files: [file], title: "Sthamly", text: buildCaption(text, link) });
      setNote(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setNote("शेयर नहीं हो सका, PNG डाउनलोड कर लें।");
    }
  }

  async function copyCaption(): Promise<void> {
    try {
      await navigator.clipboard.writeText(buildCaption(text, link));
      setNote("कैप्शन कॉपी हो गया। Instagram या WhatsApp में चिपका दें।");
    } catch {
      setNote("कैप्शन कॉपी नहीं हो सका।");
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
            {canShareFiles && (
              <button type="button" className="ash-btn" onClick={() => void share()}>
                <IconSvg d={ICON.share} />
                <span>शेयर करें</span>
              </button>
            )}
            <div className="ash-icons">
              <button
                type="button"
                className="ash-icon-btn"
                disabled={busy}
                onClick={() => void restyle()}
                aria-label="नया लुक"
                title="नया लुक"
              >
                <IconSvg d={ICON.refresh} />
              </button>
              <button
                type="button"
                className="ash-icon-btn"
                onClick={() => void copyCaption()}
                aria-label="कैप्शन कॉपी"
                title="कैप्शन कॉपी"
              >
                <IconSvg d={ICON.copy} />
              </button>
              <button type="button" className="ash-icon-btn" onClick={download} aria-label="PNG डाउनलोड" title="PNG डाउनलोड">
                <IconSvg d={ICON.download} />
              </button>
            </div>
          </div>
        )}
        {note && <p className="ash-note">{note}</p>}
      </div>
    </BottomSheet>
  );
}
