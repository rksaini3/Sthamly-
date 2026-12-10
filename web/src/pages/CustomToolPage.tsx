// Sthamly web: custom tool banao (naam, इनपुट, AI का नियम) aur chalao. Route: /custom-tool/new, /custom-tool/:id
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { ApiClientError } from "../api/client";
import {
  createCustomTool,
  deleteCustomTool,
  listCustomTools,
  runCustomTool,
  type CustomTool,
} from "../api/customTools";
import "./CustomToolPage.css";

const MAX_FIELDS = 6;

export function CustomToolPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getAccessToken } = useAuth();
  if (id === "new") return <CreateForm onDone={(newId) => navigate(`/custom-tool/${newId}`)} getToken={getAccessToken} />;
  return <RunForm id={id ?? ""} getToken={getAccessToken} onDeleted={() => navigate("/apps")} />;
}

function errText(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.code === "credits_exhausted") return "क्रेडिट कम हैं।";
    return err.message || "कुछ गड़बड़ हो गई।";
  }
  return "कुछ गड़बड़ हो गई।";
}

function CreateForm({
  onDone,
  getToken,
}: {
  onDone: (id: string) => void;
  getToken: () => Promise<string | null>;
}) {
  const [name, setName] = useState("");
  const [labels, setLabels] = useState<string[]>([""]);
  const [rule, setRule] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const fields = labels.map((l) => l.trim()).filter((l) => l.length > 0).map((label) => ({ label }));
    if (name.trim() === "" || fields.length === 0 || rule.trim() === "") {
      setError("नाम, कम से कम एक इनपुट और AI का नियम भरें।");
      return;
    }
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("login");
      const res = await createCustomTool(token, { name: name.trim(), fields, rule: rule.trim() });
      onDone(res.tool.id);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="ct">
      <header className="ct-head">
        <Link to="/apps" className="ct-back">← ऐप्स</Link>
        <h1>नया टूल बनाएँ</h1>
      </header>
      <p className="ct-sub">तीन चीज़ें भरें। फिर टूल में इनपुट डालकर जवाब पाएँ। हर बार चलाने पर 5 क्रेडिट लगेंगे।</p>

      <form className="ct-form" onSubmit={onSubmit}>
        <label className="ct-field">
          <span>1. टूल का नाम</span>
          <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="जैसे: दुकान का विज्ञापन" />
        </label>

        <fieldset className="ct-field">
          <legend>2. इनपुट (जो आप भरेंगे)</legend>
          {labels.map((l, i) => (
            <div className="ct-row" key={i}>
              <input
                value={l}
                maxLength={40}
                aria-label={`इनपुट ${i + 1}`}
                placeholder="जैसे: प्रोडक्ट का नाम"
                onChange={(e) => setLabels(labels.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {labels.length > 1 && (
                <button type="button" className="ct-ghost" onClick={() => setLabels(labels.filter((_, j) => j !== i))}>हटाएँ</button>
              )}
            </div>
          ))}
          {labels.length < MAX_FIELDS && (
            <button type="button" className="ct-ghost" onClick={() => setLabels([...labels, ""])}>+ इनपुट जोड़ें</button>
          )}
        </fieldset>

        <label className="ct-field">
          <span>3. AI का नियम</span>
          <textarea
            rows={4}
            maxLength={1000}
            value={rule}
            onChange={(e) => setRule(e.target.value)}
            placeholder="जैसे: दिए गए प्रोडक्ट के लिए 3 लाइन का आकर्षक विज्ञापन लिखो, इमोजी के साथ।"
          />
        </label>

        {error && <p className="ct-error" role="alert">{error}</p>}
        <button type="submit" className="ct-primary" disabled={busy}>{busy ? "बन रहा है…" : "टूल बनाएँ"}</button>
      </form>
    </main>
  );
}

function RunForm({
  id,
  getToken,
  onDeleted,
}: {
  id: string;
  getToken: () => Promise<string | null>;
  onDeleted: () => void;
}) {
  const [tool, setTool] = useState<CustomTool | null>(null);
  const [inputs, setInputs] = useState<string[]>([]);
  const [output, setOutput] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await listCustomTools(token);
        const found = res.tools.find((t) => t.id === id) ?? null;
        if (alive) {
          setTool(found);
          setInputs(found ? found.fields.map(() => "") : []);
        }
      } catch (err) {
        if (alive) setError(errText(err));
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, getToken]);

  async function onRun(e: FormEvent) {
    e.preventDefault();
    if (!tool) return;
    setError(null);
    setOutput(null);
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("login");
      const res = await runCustomTool(token, tool.id, inputs);
      setOutput(res.output);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!tool || !window.confirm("यह टूल हटाएँ?")) return;
    try {
      const token = await getToken();
      if (!token) return;
      await deleteCustomTool(token, tool.id);
      onDeleted();
    } catch (err) {
      setError(errText(err));
    }
  }

  if (!tool) {
    return (
      <main className="ct">
        <header className="ct-head">
          <Link to="/apps" className="ct-back">← ऐप्स</Link>
          <h1>टूल</h1>
        </header>
        {error ? <p className="ct-error" role="alert">{error}</p> : <p className="ct-sub">लोड हो रहा है…</p>}
      </main>
    );
  }

  return (
    <main className="ct">
      <header className="ct-head">
        <Link to="/apps" className="ct-back">← ऐप्स</Link>
        <h1>{tool.name}</h1>
      </header>

      <form className="ct-form" onSubmit={onRun}>
        {tool.fields.map((f, i) => (
          <label className="ct-field" key={i}>
            <span>{f.label}</span>
            <input
              value={inputs[i] ?? ""}
              maxLength={1000}
              onChange={(e) => setInputs(inputs.map((x, j) => (j === i ? e.target.value : x)))}
            />
          </label>
        ))}
        <button type="submit" className="ct-primary" disabled={busy}>{busy ? "बन रहा है…" : "चलाएँ (5 क्रेडिट)"}</button>
      </form>

      {error && <p className="ct-error" role="alert">{error}</p>}
      {output !== null && (
        <section className="ct-output" aria-label="जवाब">
          <pre>{output}</pre>
          <button type="button" className="ct-ghost" onClick={() => navigator.clipboard?.writeText(output).catch(() => undefined)}>
            कॉपी करें
          </button>
        </section>
      )}

      <button type="button" className="ct-danger" onClick={onDelete}>टूल हटाएँ</button>
    </main>
  );
}
