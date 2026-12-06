// Sthamly AI web: "प्रोजेक्ट" (Settings). Naam aur nirdesh; project ki chats mein nirdesh lagte hain. Max 5.
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { createProjectApi, deleteProjectApi, listProjects, updateProjectApi, type ProjectItem } from "../api/client";

const NAME_MAX = 60;
const INSTR_MAX = 2000;

export function ProjectsSettings() {
  const { getAccessToken } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [limit, setLimit] = useState(5);
  const [name, setName] = useState("");
  const [instr, setInstr] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function reload(): Promise<void> {
    const token = await getAccessToken();
    if (!token) return;
    const res = await listProjects(token);
    setProjects(res.projects);
    setLimit(res.limit);
  }

  useEffect(() => {
    void reload().catch(() => setMsg("प्रोजेक्ट अभी नहीं आ पा रहे।"));
    // Pehli baar load kaafi hai.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEdit(p: ProjectItem): void {
    setEditing(p.id);
    setName(p.name);
    setInstr(p.instructions);
    setMsg(null);
  }

  function reset(): void {
    setEditing(null);
    setName("");
    setInstr("");
  }

  async function onSave(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (busy || name.trim().length === 0) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      if (editing === null) {
        await createProjectApi(token, name, instr);
        setMsg("प्रोजेक्ट बन गया।");
      } else {
        await updateProjectApi(token, editing, { name, instructions: instr });
        setMsg("प्रोजेक्ट सहेज लिया।");
      }
      reset();
      await reload();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "प्रोजेक्ट सहेजा नहीं जा सका।");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await deleteProjectApi(token, id);
      if (editing === id) reset();
      await reload();
      setMsg("प्रोजेक्ट हटा दिया। उसकी चैट रहेंगी, बस प्रोजेक्ट से अलग हो जाएँगी।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "प्रोजेक्ट हटाया नहीं जा सका।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="memory-settings">
      <p className="muted small">
        प्रोजेक्ट में एक बार निर्देश लिखें (जैसे "हमेशा सरल हिंदी में जवाब दो"), तो उस प्रोजेक्ट की हर चैट में वे लागू होंगे। ({projects.length}/{limit})
      </p>

      {projects.length > 0 && (
        <ul className="memory-list">
          {projects.map((p) => (
            <li key={p.id}>
              <span><strong>{p.name}</strong>{p.instructions ? ` · ${p.instructions.slice(0, 60)}` : ""}</span>
              <span className="proj-actions">
                <button type="button" onClick={() => startEdit(p)} disabled={busy}>बदलें</button>
                <button type="button" onClick={() => void onDelete(p.id)} disabled={busy} aria-label={`${p.name} हटाएँ`}>हटाएँ</button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {(editing !== null || projects.length < limit) && (
        <form onSubmit={onSave} className="proj-form">
          <input
            type="text"
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder="प्रोजेक्ट का नाम"
            aria-label="प्रोजेक्ट का नाम"
            disabled={busy}
          />
          <textarea
            value={instr}
            maxLength={INSTR_MAX}
            onChange={(e) => setInstr(e.target.value)}
            placeholder="निर्देश (वैकल्पिक)"
            aria-label="निर्देश"
            rows={3}
            disabled={busy}
          />
          <div className="proj-form-row">
            <button type="submit" disabled={busy || name.trim().length === 0}>
              {editing === null ? "प्रोजेक्ट बनाएँ" : "सहेजें"}
            </button>
            {editing !== null && <button type="button" onClick={reset} disabled={busy}>रद्द करें</button>}
          </div>
        </form>
      )}

      {msg !== null && <p className="muted small" role="status">{msg}</p>}
    </div>
  );
}
