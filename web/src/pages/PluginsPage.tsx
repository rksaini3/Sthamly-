// Sthamly AI web: "प्लगइन्स" page. Chhote tools: GST, मार्जिन/छूट, रिमाइंडर, नोट्स.
// GST aur मार्जिन login ke bina bhi chalte hain. रिमाइंडर ke liye login chahiye.

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { createSchedule } from "../api/schedules";
import { findMarketPrice, type MarketResult } from "../api/market";
import { GST_ITEMS, GST_SOURCE_NOTE, searchGst } from "../lib/gstRates";
import {
  buildUdhaarMessage,
  DUE_LABEL,
  TONE_LABEL,
  validateUdhaar,
  whatsappLink,
  type DueChoice,
  type Tone,
} from "../lib/udhaarMessage";
import { BottomSheet } from "../components/BottomSheet";
import { VisionFillButton } from "../components/VisionFill";
import { createNote, saveNote } from "../api/notebook";
import {
  calcProfit,
  GST_CHOICES,
  GST_MODES,
  type GstMode,
  PLATFORMS,
  profitNoteText,
  type GstChoice,
  type Platform,
  type ProfitInput,
} from "../lib/profitCalc";
import { useFeatureOn } from "../lib/features";
import { MAX_STOPS, optimizeRoute, parseStops } from "../lib/routeOptimizer";
import { MAX_BUDGET, parseKnapItems, solveKnapsack, type KnapItem } from "../lib/knapsack";
import { MAX_JOBS, parseJobs, solveSchedule } from "../lib/jobShop";
import { readPrefs, type PickableRole } from "../lib/prefs";
import {
  calcDiscount,
  calcGst,
  calcMargin,
  calcBill,
  calcChange,
  calcInterest,
  calcPriceChange,
  convertUnit,
  UNIT_KEYS,
  UNIT_LABEL,
  type UnitKey,
  calcCommission,
  calcDayBook,
  calcOriginalPrice,
  calcQtyPrice,
  comparePacks,
  pluginsForRole,
  readEnabled,
  writeEnabled,
  type PluginId,
} from "../lib/plugins";
import "./PluginsPage.css";

function num(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function GstTool() {
  const [amount, setAmount] = useState("1000");
  const [rate, setRate] = useState("18");
  const [mode, setMode] = useState<"add" | "remove">("add");
  const r = calcGst(num(amount), num(rate), mode);
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">रकम (₹)
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="pl-label">GST दर
          <select value={rate} onChange={(e) => setRate(e.target.value)}>
            {["5", "12", "18", "28"].map((x) => <option key={x} value={x}>{x}%</option>)}
          </select>
        </label>
      </div>
      <div className="pl-seg" role="group" aria-label="कैसे गिनें">
        <button type="button" aria-pressed={mode === "add"} className={mode === "add" ? "on" : ""} onClick={() => setMode("add")}>टैक्स जोड़ें</button>
        <button type="button" aria-pressed={mode === "remove"} className={mode === "remove" ? "on" : ""} onClick={() => setMode("remove")}>टैक्स निकालें</button>
      </div>
      <dl className="pl-result">
        <dt>बिना टैक्स</dt><dd>₹{r.base}</dd>
        <dt>GST</dt><dd>₹{r.tax}</dd>
        <dt>CGST / SGST</dt><dd>₹{r.cgst} / ₹{r.sgst}</dd>
        <dt>कुल</dt><dd><strong>₹{r.total}</strong></dd>
      </dl>
    </div>
  );
}

function MarginTool() {
  const [cost, setCost] = useState("80");
  const [sell, setSell] = useState("100");
  const [price, setPrice] = useState("250");
  const [off, setOff] = useState("10");
  const m = calcMargin(num(cost), num(sell));
  const d = calcDiscount(num(price), num(off));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">खरीद का दाम (₹)
          <input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
        </label>
        <label className="pl-label">बिक्री का दाम (₹)
          <input inputMode="decimal" value={sell} onChange={(e) => setSell(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>मुनाफ़ा</dt><dd>₹{m.profit}</dd>
        <dt>मार्जिन</dt><dd>{m.marginPct}%</dd>
      </dl>
      <hr className="pl-hr" />
      <div className="pl-row">
        <label className="pl-label">सामान का दाम (₹)
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="pl-label">छूट (%)
          <input inputMode="decimal" value={off} onChange={(e) => setOff(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>छूट के बाद</dt><dd>₹{d.final}</dd>
        <dt>बचत</dt><dd>₹{d.saved}</dd>
      </dl>
    </div>
  );
}

function BillTool() {
  const [rows, setRows] = useState<{ qty: string; price: string }[]>([{ qty: "1", price: "100" }]);
  const { total, lines } = calcBill(rows.map((r) => ({ qty: num(r.qty), price: num(r.price) })));
  function update(i: number, key: "qty" | "price", v: string) {
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  }
  return (
    <div className="pl-body">
      {rows.map((r, i) => (
        <div className="pl-row" key={i}>
          <label className="pl-label">मात्रा
            <input inputMode="decimal" value={r.qty} onChange={(e) => update(i, "qty", e.target.value)} />
          </label>
          <label className="pl-label">दाम (₹)
            <input inputMode="decimal" value={r.price} onChange={(e) => update(i, "price", e.target.value)} />
          </label>
          {rows.length > 1 && (
            <button type="button" className="pl-link-btn" onClick={() => setRows((p) => p.filter((_, j) => j !== i))}>हटाएँ</button>
          )}
        </div>
      ))}
      <button type="button" className="pl-link-btn" onClick={() => setRows((p) => [...p, { qty: "1", price: "" }])}>+ सामान जोड़ें</button>
      <dl className="pl-result">
        <dt>सामान की लाइनें</dt><dd>{lines}</dd>
        <dt>कुल बिल</dt><dd><strong>₹{total}</strong></dd>
      </dl>
    </div>
  );
}

function ChangeTool() {
  const [total, setTotal] = useState("235");
  const [paid, setPaid] = useState("500");
  const r = calcChange(num(total), num(paid));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">बिल (₹)
          <input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} />
        </label>
        <label className="pl-label">ग्राहक ने दिए (₹)
          <input inputMode="decimal" value={paid} onChange={(e) => setPaid(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        {r.short > 0 ? (
          <><dt>और चाहिए</dt><dd>₹{r.short}</dd></>
        ) : (
          <><dt>वापस करें</dt><dd><strong>₹{r.change}</strong></dd></>
        )}
      </dl>
    </div>
  );
}

function UnitTool() {
  const [value, setValue] = useState("1");
  const [from, setFrom] = useState<UnitKey>("kg");
  const [to, setTo] = useState<UnitKey>("g");
  const out = convertUnit(num(value), from, to);
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">मात्रा
          <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <label className="pl-label">से
          <select value={from} onChange={(e) => setFrom(e.target.value as UnitKey)}>
            {UNIT_KEYS.map((k) => <option key={k} value={k}>{UNIT_LABEL[k]}</option>)}
          </select>
        </label>
        <label className="pl-label">में
          <select value={to} onChange={(e) => setTo(e.target.value as UnitKey)}>
            {UNIT_KEYS.map((k) => <option key={k} value={k}>{UNIT_LABEL[k]}</option>)}
          </select>
        </label>
      </div>
      <dl className="pl-result">
        <dt>नतीजा</dt>
        <dd>{out === null ? "ये इकाइयाँ आपस में नहीं बदलतीं" : <strong>{out} {UNIT_LABEL[to]}</strong>}</dd>
      </dl>
    </div>
  );
}

function PriceChangeTool() {
  const [oldP, setOldP] = useState("100");
  const [newP, setNewP] = useState("120");
  const r = calcPriceChange(num(oldP), num(newP));
  const sign = r.diff > 0 ? "+" : "";
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">पुराना दाम (₹)
          <input inputMode="decimal" value={oldP} onChange={(e) => setOldP(e.target.value)} />
        </label>
        <label className="pl-label">नया दाम (₹)
          <input inputMode="decimal" value={newP} onChange={(e) => setNewP(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>बदलाव</dt>
        <dd><strong>{sign}₹{r.diff} ({sign}{r.pct}%)</strong></dd>
      </dl>
    </div>
  );
}

function InterestTool() {
  const [principal, setPrincipal] = useState("10000");
  const [monthly, setMonthly] = useState("2");
  const [months, setMonths] = useState("3");
  const r = calcInterest(num(principal), num(monthly), num(months));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">उधार की रकम (₹)
          <input inputMode="decimal" value={principal} onChange={(e) => setPrincipal(e.target.value)} />
        </label>
        <label className="pl-label">ब्याज (% महीना)
          <input inputMode="decimal" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
        </label>
        <label className="pl-label">महीने
          <input inputMode="decimal" value={months} onChange={(e) => setMonths(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>ब्याज</dt><dd>₹{r.interest}</dd>
        <dt>कुल वापसी</dt><dd><strong>₹{r.total}</strong></dd>
      </dl>
    </div>
  );
}

function CommissionTool() {
  const [amount, setAmount] = useState("5000");
  const [pct, setPct] = useState("2");
  const r = calcCommission(num(amount), num(pct));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">बिक्री (₹)
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="pl-label">कमीशन (%)
          <input inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>कमीशन</dt><dd>₹{r.commission}</dd>
        <dt>हाथ में</dt><dd><strong>₹{r.net}</strong></dd>
      </dl>
    </div>
  );
}

function DayBookTool() {
  const [sales, setSales] = useState("8500");
  const [expenses, setExpenses] = useState("1200");
  const r = calcDayBook(num(sales), num(expenses));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">आज की बिक्री (₹)
          <input inputMode="decimal" value={sales} onChange={(e) => setSales(e.target.value)} />
        </label>
        <label className="pl-label">आज का खर्च (₹)
          <input inputMode="decimal" value={expenses} onChange={(e) => setExpenses(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>{r.net >= 0 ? "बचत" : "घाटा"}</dt><dd><strong>₹{Math.abs(r.net)}</strong></dd>
      </dl>
    </div>
  );
}

function QtyPriceTool() {
  const [perKg, setPerKg] = useState("60");
  const [grams, setGrams] = useState("250");
  const price = calcQtyPrice(num(perKg), num(grams));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">भाव (₹ प्रति किलो)
          <input inputMode="decimal" value={perKg} onChange={(e) => setPerKg(e.target.value)} />
        </label>
        <label className="pl-label">वज़न (ग्राम)
          <input inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>दाम</dt><dd><strong>₹{price}</strong></dd>
      </dl>
    </div>
  );
}

function PackCompareTool() {
  const [gA, setGA] = useState("1000");
  const [pA, setPA] = useState("80");
  const [gB, setGB] = useState("500");
  const [pB, setPB] = useState("45");
  const r = comparePacks({ grams: num(gA), price: num(pA) }, { grams: num(gB), price: num(pB) });
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">पैक A वज़न (ग्राम)
          <input inputMode="decimal" value={gA} onChange={(e) => setGA(e.target.value)} />
        </label>
        <label className="pl-label">पैक A दाम (₹)
          <input inputMode="decimal" value={pA} onChange={(e) => setPA(e.target.value)} />
        </label>
      </div>
      <div className="pl-row">
        <label className="pl-label">पैक B वज़न (ग्राम)
          <input inputMode="decimal" value={gB} onChange={(e) => setGB(e.target.value)} />
        </label>
        <label className="pl-label">पैक B दाम (₹)
          <input inputMode="decimal" value={pB} onChange={(e) => setPB(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        {r === null ? (
          <><dt>नतीजा</dt><dd>वज़न और दाम भरें</dd></>
        ) : (
          <>
            <dt>पैक A</dt><dd>₹{r.perKgA} प्रति किलो</dd>
            <dt>पैक B</dt><dd>₹{r.perKgB} प्रति किलो</dd>
            <dt>सस्ता</dt><dd><strong>{r.cheaper === "same" ? "दोनों बराबर" : r.cheaper === "a" ? "पैक A" : "पैक B"}</strong></dd>
          </>
        )}
      </dl>
    </div>
  );
}

function OriginalPriceTool() {
  const [finalP, setFinalP] = useState("450");
  const [pct, setPct] = useState("10");
  const orig = calcOriginalPrice(num(finalP), num(pct));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">छूट के बाद मिला (₹)
          <input inputMode="decimal" value={finalP} onChange={(e) => setFinalP(e.target.value)} />
        </label>
        <label className="pl-label">छूट (%)
          <input inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>असली दाम</dt>
        <dd>{orig === null ? "छूट 100% से कम रखें" : <strong>₹{orig}</strong>}</dd>
      </dl>
    </div>
  );
}

function UdhaarSheet({ onClose }: { onClose: () => void }) {
  const { getAccessToken } = useAuth();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [due, setDue] = useState<DueChoice>("tomorrow");
  const [tone, setTone] = useState<Tone>("normal");
  const [message, setMessage] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function onBuild(e: FormEvent) {
    e.preventDefault();
    const problem = validateUdhaar(name, num(amount));
    if (problem) {
      setErr(problem);
      setMessage(null);
      return;
    }
    setErr(null);
    setMessage(buildUdhaarMessage({ name: name.trim(), amount: num(amount), due: DUE_LABEL[due], tone }));
  }

  return (
    <BottomSheet title="उधार का रिमाइंडर" onClose={onClose}>
      <form className="pl-body" onSubmit={onBuild}>
        <VisionFillButton
          form="udhar_reminder"
          getAccessToken={getAccessToken}
          onFields={(f) => {
            if (typeof f.name === "string") setName(f.name);
            if (typeof f.amount === "number") setAmount(String(f.amount));
            if (typeof f.phone === "string") setPhone(f.phone);
          }}
        />
        <label className="pl-label">ग्राहक का नाम
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="pl-label">बकाया राशि (₹)
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <div className="pl-seg" role="group" aria-label="कब तक">
          {(["today", "tomorrow", "in3"] as DueChoice[]).map((d) => (
            <button key={d} type="button" aria-pressed={due === d} className={due === d ? "on" : ""} onClick={() => setDue(d)}>
              {DUE_LABEL[d]}
            </button>
          ))}
        </div>
        <div className="pl-seg" role="group" aria-label="लहजा">
          {(["polite", "normal", "strict"] as Tone[]).map((t) => (
            <button key={t} type="button" aria-pressed={tone === t} className={tone === t ? "on" : ""} onClick={() => setTone(t)}>
              {TONE_LABEL[t]}
            </button>
          ))}
        </div>
        <label className="pl-label">WhatsApp नंबर (वैकल्पिक)
          <input inputMode="tel" value={phone} maxLength={15} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button type="submit" className="pl-primary">संदेश बनाएँ</button>
        {err && <p className="pl-note" role="alert">{err}</p>}
        {message && (
          <div className="pl-answer">
            <p>{message}</p>
            <a className="pl-primary pl-link" href={whatsappLink(message, phone)} target="_blank" rel="noopener noreferrer">
              WhatsApp पर भेजें
            </a>
          </div>
        )}
      </form>
    </BottomSheet>
  );
}

function ProfitSheet({ onClose }: { onClose: () => void }) {
  const { getAccessToken } = useAuth();
  const [platform, setPlatform] = useState<Platform>("Meesho");
  const [cost, setCost] = useState("");
  const [sell, setSell] = useState("");
  const [commission, setCommission] = useState("");
  const [shipping, setShipping] = useState("");
  const [gst, setGst] = useState<GstChoice>(0);
  const [gstMode, setGstMode] = useState<GstMode>("inclusive");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const input: ProfitInput = {
    cost: num(cost),
    sell: num(sell),
    commissionPct: num(commission),
    shipping: num(shipping),
    gstPct: gst,
    gstMode,
  };
  const r = calcProfit(input);
  const ready = num(sell) > 0;

  async function onSave() {
    setErr(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("नोटबुक में सेव करने के लिए पहले लॉग-इन करें।");
      const note = await createNote(token);
      await saveNote(token, note.id, {
        title: `मुनाफ़ा हिसाब: ${platform}`,
        body: profitNoteText(platform, input, r),
      });
      setSaved(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "सेव नहीं हो पाया। दोबारा कोशिश करें।");
    }
  }

  return (
    <BottomSheet title="प्रॉफ़िट कैलकुलेटर" onClose={onClose}>
      <div className="pl-body">
        <VisionFillButton
          form="profit_calculator"
          getAccessToken={getAccessToken}
          onFields={(f) => {
            if (typeof f.platform === "string" && (PLATFORMS as readonly string[]).includes(f.platform)) {
              setPlatform(f.platform as Platform);
            }
            if (typeof f.costPrice === "number") setCost(String(f.costPrice));
            if (typeof f.sellingPrice === "number") setSell(String(f.sellingPrice));
            if (typeof f.commissionPercent === "number") setCommission(String(f.commissionPercent));
            if (typeof f.shippingCost === "number") setShipping(String(f.shippingCost));
            if (typeof f.gstPercent === "number" && (GST_CHOICES as readonly number[]).includes(f.gstPercent)) {
              setGst(f.gstPercent as GstChoice);
            }
          }}
        />
        <div className="pl-seg" role="group" aria-label="प्लेटफ़ॉर्म">
          {PLATFORMS.map((p) => (
            <button key={p} type="button" aria-pressed={platform === p} className={platform === p ? "on" : ""} onClick={() => setPlatform(p)}>
              {p}
            </button>
          ))}
        </div>
        <div className="pl-row">
          <label className="pl-label">खरीद मूल्य (₹)
            <input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
          </label>
          <label className="pl-label">बिक्री मूल्य (₹, GST सहित)
            <input inputMode="decimal" value={sell} onChange={(e) => setSell(e.target.value)} />
          </label>
        </div>
        <div className="pl-row">
          <label className="pl-label">प्लेटफ़ॉर्म कमीशन (%)
            <input inputMode="decimal" value={commission} placeholder="अपने हिसाब से" onChange={(e) => setCommission(e.target.value)} />
          </label>
          <label className="pl-label">शिपिंग + पैकिंग (₹)
            <input inputMode="decimal" value={shipping} onChange={(e) => setShipping(e.target.value)} />
          </label>
        </div>
        <div className="pl-seg" role="group" aria-label="GST दर">
          {GST_CHOICES.map((g) => (
            <button key={g} type="button" aria-pressed={gst === g} className={gst === g ? "on" : ""} onClick={() => setGst(g)}>
              GST {g}%
            </button>
          ))}
        </div>
        <div className="pl-seg" role="group" aria-label="GST का हिसाब">
          {GST_MODES.map((g) => (
            <button key={g} type="button" aria-pressed={gstMode === g} className={gstMode === g ? "on" : ""} onClick={() => setGstMode(g)}>
              {g === "inclusive" ? "GST शामिल" : "GST अलग से"}
            </button>
          ))}
        </div>
        {ready ? (
          <>
            <dl className="pl-result">
              <dt>शुद्ध मुनाफ़ा</dt><dd><strong>₹{r.netProfit}</strong></dd>
              <dt>मार्जिन</dt><dd>{r.marginPct}%</dd>
              <dt>कमीशन</dt><dd>₹{r.commission}</dd>
              <dt>GST हिस्सा</dt><dd>₹{r.gstAmount}</dd>
              <dt>ग्राहक का भुगतान</dt><dd>₹{r.customerPays}</dd>
            </dl>
            <p className="pl-note">कमीशन का % और शिपिंग आप अपने प्लेटफ़ॉर्म के हिसाब से डालें। कमीशन पर लगने वाला GST इसमें नहीं जोड़ा गया है।</p>
            <button type="button" className="pl-primary" disabled={saved} onClick={onSave}>
              {saved ? "नोटबुक में सेव हो गया" : "मेरी नोटबुक में सेव करें"}
            </button>
          </>
        ) : (
          <p className="pl-note">बिक्री मूल्य डालें, नतीजा यहीं दिखेगा।</p>
        )}
        {err && <p className="pl-note" role="alert">{err}</p>}
      </div>
    </BottomSheet>
  );
}

function RouteTool() {
  const [text, setText] = useState("घर, 0, 0\nदुकान A, 4, 3\nदुकान B, 8, 1\nग्राहक C, 6, 7");
  const [result, setResult] = useState<ReturnType<typeof optimizeRoute> | null>(null);
  const [stops, setStops] = useState<ReturnType<typeof parseStops>["stops"]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseStops(text);
    setErrors(parsed.errors);
    setStops(parsed.stops);
    if (parsed.errors.length > 0) { setResult(null); return; }
    setResult(optimizeRoute(parsed.stops));
  }

  return (
    <div className="pl-body">
      <p className="pl-note">
        हर लाइन में "नाम, x, y" लिखें (ज़्यादा से ज़्यादा {MAX_STOPS} स्टॉप)। पहला स्टॉप शुरुआत है और रास्ता वहीं लौटता है।
        दूरी सीधी रेखा की है, सड़क की नहीं। यह साधारण गणित है, क्वांटम नहीं।
      </p>
      <label className="pl-label">स्टॉप
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="button" className="pl-primary" onClick={run}>रूट निकालें</button>
      {errors.map((e) => <p key={e} className="pl-note">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p>सबसे छोटा क्रम: {result.order.map((i) => stops[i]?.name ?? "").join(" → ")} → {stops[result.order[0] ?? 0]?.name ?? ""}</p>
          <p>कुल दूरी: {result.bestLength.toFixed(1)} (पहले वाले तरीके से {result.startLength.toFixed(1)}, {result.savingPct.toFixed(1)}% कम)</p>
        </div>
      )}
    </div>
  );
}

function KnapsackTool() {
  const [text, setText] = useState("साबुन, 120, 30\nतेल, 200, 55\nचावल, 350, 80\nदाल, 180, 40");
  const [budget, setBudget] = useState("500");
  const [items, setItems] = useState<KnapItem[]>([]);
  const [result, setResult] = useState<ReturnType<typeof solveKnapsack>>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseKnapItems(text);
    const b = Number(budget);
    const errs = [...parsed.errors];
    if (!Number.isInteger(b) || b < 0 || b > MAX_BUDGET) errs.push(`बजट 0 से ${MAX_BUDGET} के बीच पूरा अंक हो`);
    setErrors(errs);
    setItems(parsed.items);
    setResult(errs.length === 0 ? solveKnapsack(parsed.items, b) : null);
  }

  return (
    <div className="pl-body">
      <p className="pl-note">हर लाइन में "नाम, कीमत, फ़ायदा" लिखें (कीमत पूरा अंक)। बजट के अंदर सबसे ज़्यादा फ़ायदा चुना जाएगा। यह सटीक हिसाब है (DP)।</p>
      <label className="pl-label">आइटम
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="pl-label">बजट (₹)
        <input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
      </label>
      <button type="button" className="pl-primary" onClick={run}>सबसे अच्छा चुनाव</button>
      {errors.map((e) => <p key={e} className="pl-note">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p>चुने गए: {result.chosen.length === 0 ? "कोई नहीं" : result.chosen.map((i) => items[i]?.name ?? "").join(", ")}</p>
          <p>कुल कीमत: ₹{result.cost} | कुल फ़ायदा: {result.value}</p>
        </div>
      )}
    </div>
  );
}

function ScheduleTool() {
  const [text, setText] = useState("2:5, 1:3\n1:2, 2:4");
  const [result, setResult] = useState<ReturnType<typeof solveSchedule>>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseJobs(text);
    setErrors(parsed.errors);
    setResult(parsed.errors.length === 0 ? solveSchedule(parsed.jobs) : null);
  }

  return (
    <div className="pl-body">
      <p className="pl-note">हर लाइन एक काम है। उसके चरण "मशीन:समय" में, कॉमा से अलग (जैसे 2:5, 1:3 = पहले मशीन 2 पर 5 मिनट, फिर मशीन 1 पर 3 मिनट)। ज़्यादा से ज़्यादा {MAX_JOBS} काम।</p>
      <label className="pl-label">काम
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="button" className="pl-primary" onClick={run}>शेड्यूल बनाएँ</button>
      {errors.map((e) => <p key={e} className="pl-note">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p>कुल समय (सबसे छोटा): {result.makespan}</p>
          <p>पहले वाले तरीके से: {result.greedyMakespan}{result.greedyMakespan > 0 ? ` (${(((result.greedyMakespan - result.makespan) / result.greedyMakespan) * 100).toFixed(1)}% कम)` : ""}</p>
        </div>
      )}
    </div>
  );
}

function ProfitTool() {
  const [open, setOpen] = useState(false);
  return (
    <div className="pl-body">
      <p className="pl-note">प्लेटफ़ॉर्म चुनें, दाम और कमीशन डालें। असली मुनाफ़ा और मार्जिन तुरंत दिखेगा।</p>
      <button type="button" className="pl-primary" onClick={() => setOpen(true)}>कैलकुलेटर खोलें</button>
      {open && <ProfitSheet onClose={() => setOpen(false)} />}
    </div>
  );
}

function UdhaarTool() {
  const [open, setOpen] = useState(false);
  return (
    <div className="pl-body">
      <p className="pl-note">नाम, बकाया रकम और समय डालें। संदेश तैयार होगा, फिर WhatsApp पर भेजें।</p>
      <button type="button" className="pl-primary" onClick={() => setOpen(true)}>नया संदेश बनाएँ</button>
      {open && <UdhaarSheet onClose={() => setOpen(false)} />}
    </div>
  );
}

function GstRateTool() {
  const [q, setQ] = useState("");
  const results = q.trim().length >= 2 ? searchGst(q) : [];
  return (
    <div className="pl-body">
      <label className="pl-label">सामान का नाम
        <input value={q} maxLength={40} placeholder="जैसे: घी, चावल, साबुन" onChange={(e) => setQ(e.target.value)} />
      </label>
      {q.trim().length >= 2 && results.length === 0 && (
        <p className="pl-note">यह सामान सूची में नहीं है।</p>
      )}
      {results.length > 0 && (
        <ul className="pl-gst-list">
          {results.map((r) => (
            <li key={r.name}>
              <strong>{r.name}</strong>: {r.rate}% GST
              <div className="pl-note">{r.note}</div>
            </li>
          ))}
        </ul>
      )}
      <p className="pl-note">{GST_SOURCE_NOTE}</p>
      <p className="pl-note">सूची में {GST_ITEMS.length} सामान हैं।</p>
    </div>
  );
}

function MarketTool() {
  const { status, getAccessToken } = useAuth();
  const [item, setItem] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<MarketResult | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (status !== "signed_in") {
    return <p className="pl-note">भाव खोजने के लिए पहले <Link to="/login">लॉग-इन</Link> करें।</p>;
  }

  async function onSearch(e: FormEvent) {
    e.preventDefault();
    const name = item.trim();
    if (name.length === 0) {
      setErr("सामान का नाम लिखें।");
      return;
    }
    setBusy(true);
    setErr(null);
    setResult(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      setResult(await findMarketPrice(token, name));
    } catch (error) {
      setErr(error instanceof Error ? error.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pl-body" onSubmit={onSearch}>
      <label className="pl-label">सामान का नाम
        <input value={item} maxLength={80} placeholder="जैसे: प्याज़" onChange={(e) => setItem(e.target.value)} />
      </label>
      <button type="submit" className="pl-primary" disabled={busy}>{busy ? "खोज रहे हैं…" : "भाव खोजें"}</button>
      {err && <p className="pl-note" role="alert">{err}</p>}
      {result && result.found && (
        <div className="pl-answer">
          <p>{result.text}</p>
          <p className="pl-note">खोज की तारीख: {result.searched_on}</p>
          <ul className="pl-sources">
            {result.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {result && !result.found && <p className="pl-note">{result.message}</p>}
    </form>
  );
}

function ReminderTool() {
  const { status, getAccessToken } = useAuth();
  const [text, setText] = useState("");
  const [when, setWhen] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (status !== "signed_in") {
    return <p className="pl-note">रिमाइंडर के लिए पहले <Link to="/login">लॉग-इन</Link> करें।</p>;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (t.length === 0) {
      setMsg("याद दिलाने वाली बात लिखें।");
      return;
    }
    const runAt = new Date(when);
    if (Number.isNaN(runAt.getTime())) {
      setMsg("समय सही नहीं है।");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await createSchedule(token, `इस बात की छोटी याद दिलाने वाली लाइन लिखें: ${t}`, runAt);
      setText("");
      setMsg("रिमाइंडर लग गया। समय आने पर चैट में दिखेगा।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pl-body" onSubmit={onSubmit}>
      <label className="pl-label">क्या याद दिलाएँ
        <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="जैसे: सप्लायर को फ़ोन करना" />
      </label>
      <label className="pl-label">कब
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </label>
      <button type="submit" className="pl-primary" disabled={busy}>{busy ? "लगा रहे हैं…" : "रिमाइंडर लगाएँ"}</button>
      {msg && <p className="pl-note" role="status">{msg}</p>}
    </form>
  );
}

const ROLE_LABEL: Record<PickableRole, string> = {
  general: "सामान्य",
  seller: "बिज़नेस",
  shop: "दुकान",
  creator: "क्रिएटर",
  farmer: "किसान",
  quantum: "क्वांटम लैब",
  logistics: "लॉजिस्टिक्स",
  study: "पढ़ाई",
  legal: "कानूनी",
  govt: "सरकारी काम",
  developer: "डेवलपर",
  research: "रिसर्चर",
};

export function PluginsPage() {
  const scheduleOn = useFeatureOn("schedule");
  // Users ke chune hue rol (settings/home se). Inhi ke chip dikhte hain.
  const [picked] = useState<PickableRole[]>(() => readPrefs().roles);
  const [role, setRole] = useState<PickableRole | "all">("all");
  const [enabled, setEnabled] = useState<Record<PluginId, boolean>>(() => readEnabled());
  const [open, setOpen] = useState<PluginId | null>(null);
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const matches = (title: string, hint: string) =>
    !needle || title.toLowerCase().includes(needle) || hint.toLowerCase().includes(needle);

  function toggle(id: PluginId) {
    const next = { ...enabled, [id]: !enabled[id] };
    setEnabled(next);
    writeEnabled(next);
    if (!next[id] && open === id) setOpen(null);
  }

  return (
    <main className="pl">
      <header className="pl-head">
        <Link to="/chat" className="pl-back">← चैट</Link>
        <h1>कस्टम ऐप्स</h1>
      </header>
      <p className="pl-sub">हमारे बनाए छोटे ऐप्स। इन्हें चालू या बंद करें। कनेक्टर भी आगे इसी जगह जुड़ेंगे।</p>
      <Link to="/apps" className="pl-apps-link">हमारे ऐप्स और कनेक्टर →</Link>

      <input
        type="search"
        className="pl-search"
        placeholder="कस्टम ऐप या कनेक्टर खोजें"
        aria-label="ऐप खोजें"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="pl-seg pl-roles" role="group" aria-label="श्रेणी के हिसाब से टूल">
        <button type="button" aria-pressed={role === "all"} className={role === "all" ? "on" : ""} onClick={() => setRole("all")}>सभी</button>
        {picked.map((r) => (
          <button key={r} type="button" aria-pressed={role === r} className={role === r ? "on" : ""} onClick={() => setRole(r)}>
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      <ul className="pl-list">
        {pluginsForRole(role).filter((p) => matches(p.title, p.hint)).map((p) => {
          const on = enabled[p.id];
          const isOpen = open === p.id;
          const hidden = p.id === "reminder" && !scheduleOn;
          if (hidden) return null;
          return (
            <li key={p.id} className="pl-card">
              <div className="pl-card-top">
                <button
                  type="button"
                  className="pl-title"
                  onClick={() => on && setOpen(isOpen ? null : p.id)}
                  aria-expanded={isOpen}
                  disabled={!on}
                >
                  <span>{p.title}</span>
                  <small>{p.hint}</small>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${p.title} चालू या बंद`}
                  className={on ? "pl-switch on" : "pl-switch"}
                  onClick={() => toggle(p.id)}
                >
                  <span />
                </button>
              </div>
              {on && <p className="pl-example">उदाहरण: {p.example}</p>}
              {on && isOpen && p.id === "gst" && <GstTool />}
              {on && isOpen && p.id === "margin" && <MarginTool />}
              {on && isOpen && p.id === "bill" && <BillTool />}
              {on && isOpen && p.id === "change" && <ChangeTool />}
              {on && isOpen && p.id === "units" && <UnitTool />}
              {on && isOpen && p.id === "pricechange" && <PriceChangeTool />}
              {on && isOpen && p.id === "interest" && <InterestTool />}
              {on && isOpen && p.id === "commission" && <CommissionTool />}
              {on && isOpen && p.id === "daybook" && <DayBookTool />}
              {on && isOpen && p.id === "qtyprice" && <QtyPriceTool />}
              {on && isOpen && p.id === "packs" && <PackCompareTool />}
              {on && isOpen && p.id === "original" && <OriginalPriceTool />}
              {on && isOpen && p.id === "gstrate" && <GstRateTool />}
              {on && isOpen && p.id === "udhaar" && <UdhaarTool />}
              {on && isOpen && p.id === "profit" && <ProfitTool />}
              {on && isOpen && p.id === "route" && <RouteTool />}
              {on && isOpen && p.id === "knapsack" && <KnapsackTool />}
              {on && isOpen && p.id === "schedule" && <ScheduleTool />}
              {on && isOpen && p.id === "market" && <MarketTool />}
              {on && isOpen && p.id === "reminder" && <ReminderTool />}
              {on && isOpen && p.id === "notes" && (
                <div className="pl-body">
                  <Link to="/notebook" className="pl-primary pl-link">नोट्स खोलें</Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <section className="pl-connectors" aria-label="कनेक्टर">
        <h2>कनेक्टर</h2>
        <p className="pl-note">WhatsApp, Google Sheets और दूसरे कनेक्टर जल्द यहीं जुड़ेंगे और खोज में भी दिखेंगे।</p>
      </section>
    </main>
  );
}
