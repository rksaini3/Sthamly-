// Sthamly AI web: "मेरा QR और एजेंट लिंक" page.
// Aap apna agent chunte hain; uska live link QR ban jaata hai. Jo scan kare wo isi agent se chat karega.
// Referral aur reward ki baat nahi hai. Dukaan ka WhatsApp QR waisa hi hai.

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import {
  createLiveShareApi,
  getLiveShareApi,
  listCustomAgents,
  type CustomAgentItem,
  type LiveShareInfo,
} from "../api/client";
import { normalizeIndianMobile, shopWhatsappLink } from "../lib/shopWhatsappQr";
import "./QrPage.css";

// दुकान का WhatsApp QR अभी page par nahi dikhta. Code rakha hai; wapas dikhana ho to true karein.
const SHOW_SHOP_QR = false;

// दुकान का नंबर: सिर्फ़ इसी उपकरण पर याद रहता है (सुविधा के लिए), सर्वर पर नहीं जाता।
const SHOP_KEY = "sthamly.shopWhatsapp";

function readShopNumber(): string {
  try {
    return localStorage.getItem(SHOP_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveShopNumber(value: string): void {
  try {
    localStorage.setItem(SHOP_KEY, value);
  } catch {
    // Storage band ho to bas yaad nahi rahega; page par kaam chalta rahega.
  }
}

export function QrPage() {
  const { user, getAccessToken } = useAuth();
  const [agents, setAgents] = useState<CustomAgentItem[] | null>(null);
  const [agentId, setAgentId] = useState<string>("");
  const [live, setLive] = useState<LiveShareInfo | null>(null);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveError, setLiveError] = useState("");
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shopInput, setShopInput] = useState<string>(readShopNumber);
  const [shopMsg, setShopMsg] = useState("");
  const [shopDataUrl, setShopDataUrl] = useState<string | null>(null);

  const shopDigits = normalizeIndianMobile(shopInput);
  const shopLink = shopDigits !== null ? shopWhatsappLink(shopDigits, shopMsg) : "";

  const selected = agents?.find((a) => a.id === agentId) ?? null;
  const link = live ? `${window.location.origin}${live.url}` : "";

  // Apne (owner ke) agents ki list. Dost ke live agent yahan nahi aate.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await listCustomAgents(token);
        if (!alive) return;
        const own = res.agents.filter((a) => !a.shared);
        setAgents(own);
        setAgentId((cur) => cur || own[0]?.id || "");
      } catch {
        if (alive) setAgents([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user, getAccessToken]);

  // Chune hue agent ka chalu live link (agar hai).
  useEffect(() => {
    if (!agentId) {
      setLive(null);
      return;
    }
    let alive = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await getLiveShareApi(token, agentId);
        if (alive) setLive(res.share);
      } catch {
        if (alive) setLive(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [agentId, getAccessToken]);

  useEffect(() => {
    if (!link) {
      setDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(link, { width: 320, margin: 2, color: { dark: "#000000", light: "#ffffff" } })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [link]);

  useEffect(() => {
    if (!shopLink) {
      setShopDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(shopLink, { width: 320, margin: 2, color: { dark: "#000000", light: "#ffffff" } })
      .then((url) => {
        if (!cancelled) setShopDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setShopDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [shopLink]);

  // Live link nahi hai to banata hai (pehle se hai to wahi dikhta hai).
  async function makeLive(): Promise<void> {
    if (!agentId) return;
    setLiveBusy(true);
    setLiveError("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("login");
      await createLiveShareApi(token, agentId);
      const res = await getLiveShareApi(token, agentId);
      setLive(res.share);
    } catch {
      setLiveError("लाइव लिंक नहीं बन पाया। दोबारा कोशिश करें।");
    } finally {
      setLiveBusy(false);
    }
  }

  async function copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard band ho to link screen par dikh hi raha hai.
    }
  }

  if (!user) return null;

  const shareText = `${selected?.name ?? "Sthamly"} एजेंट, Sthamly पर: ${link}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div className="qr-page">
      <header className="qr-head">
        <Link to="/chat" className="qr-back" aria-label="वापस चैट पर">
          ←
        </Link>
        <h1>मेरा QR और एजेंट लिंक</h1>
      </header>

      <main className="qr-body">
        {agents === null ? (
          <p className="qr-note" role="status">एजेंट लोड हो रहे हैं…</p>
        ) : agents.length === 0 ? (
          <p className="qr-note">
            अभी आपका कोई एजेंट नहीं है। पहले <Link to="/chat">चैट</Link> में एजेंट बनाएँ।
          </p>
        ) : (
          <label className="qr-shop-field">
            एजेंट चुनें
            <select className="qr-select" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </label>
        )}

        {selected !== null && live === null && (
          <div className="qr-actions">
            <button type="button" className="qr-btn qr-btn-primary" onClick={() => void makeLive()} disabled={liveBusy}>
              {liveBusy ? "लिंक चालू हो रहा है…" : "लाइव लिंक चालू करें"}
            </button>
          </div>
        )}
        {liveError !== "" && <p className="qr-note" role="alert">{liveError}</p>}

        {link !== "" && (
          <>
            <div className="qr-card">
              {dataUrl ? (
                <img className="qr-img" src={dataUrl} alt={`${selected?.name ?? "एजेंट"} का QR कोड`} width={260} height={260} />
              ) : (
                <div className="qr-img qr-img-placeholder" role="status">
                  QR बन रहा है…
                </div>
              )}
              {live && <p className="qr-code-label">अब तक जुड़े: <strong>{live.member_count}</strong></p>}
            </div>

            <div className="qr-link-row">
              <input className="qr-link" value={link} readOnly aria-label="एजेंट लिंक" onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="qr-btn" onClick={() => void copyLink()}>
                {copied ? "कॉपी हो गया" : "कॉपी करें"}
              </button>
            </div>

            <div className="qr-actions">
              {dataUrl && (
                <a className="qr-btn qr-btn-primary" href={dataUrl} download="sthamly-agent-qr.png">
                  QR डाउनलोड करें
                </a>
              )}
              <a className="qr-btn" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                WhatsApp पर शेयर करें
              </a>
            </div>
          </>
        )}

        {SHOW_SHOP_QR && (
        <section className="qr-card qr-shop" aria-labelledby="qr-shop-title">
          <h2 id="qr-shop-title" className="qr-shop-title">दुकान का WhatsApp QR (पोस्टर के लिए)</h2>
          <p className="qr-note">स्कैन करते ही ग्राहक की WhatsApp चैट आपके नंबर पर खुलती है।</p>
          <label className="qr-shop-field">
            आपका WhatsApp नंबर
            <input
              className="qr-link"
              inputMode="tel"
              maxLength={16}
              value={shopInput}
              placeholder="जैसे 9876543210"
              onChange={(e) => {
                setShopInput(e.target.value);
                saveShopNumber(e.target.value);
              }}
            />
          </label>
          {shopInput.trim() !== "" && shopDigits === null && (
            <p className="qr-note" role="alert">नंबर 10 अंकों का भारतीय मोबाइल होना चाहिए।</p>
          )}
          <label className="qr-shop-field">
            ग्राहक को पहला संदेश (वैकल्पिक)
            <input
              className="qr-link"
              maxLength={120}
              value={shopMsg}
              placeholder="जैसे नमस्ते, ऑफ़र के बारे में पूछना है"
              onChange={(e) => setShopMsg(e.target.value)}
            />
          </label>
          {shopDataUrl && (
            <>
              <img className="qr-img" src={shopDataUrl} alt="आपकी दुकान का WhatsApp QR कोड" width={260} height={260} />
              <div className="qr-actions">
                <a className="qr-btn qr-btn-primary" href={shopDataUrl} download="sthamly-shop-whatsapp-qr.png">
                  दुकान का QR डाउनलोड करें
                </a>
              </div>
            </>
          )}
        </section>
        )}

        <p className="qr-note">
          इस QR से आने वाले लोग इसी एजेंट से चैट करेंगे। आपकी फ़ाइलें आपके पास रहेंगी।
        </p>
      </main>
    </div>
  );
}
