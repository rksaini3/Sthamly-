// Sthamly AI web: chat ko project mein chunne ka chhota dropdown (top bar mein).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listProjects, setConversationProject, type ProjectItem } from "../api/client";
import "./ExportChatButton.css";

interface ProjectPickerProps {
  conversationId: string;
  currentProjectId: string | null;
  getAccessToken: () => Promise<string | null>;
}

export function ProjectPicker({ conversationId, currentProjectId, getAccessToken }: ProjectPickerProps) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [value, setValue] = useState<string>(currentProjectId ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setValue(currentProjectId ?? "");
    setMsg(null);
  }, [conversationId, currentProjectId]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const token = await getAccessToken();
      if (!token) return;
      const res = await listProjects(token).catch(() => null);
      if (alive && res) setProjects(res.projects);
    })();
    return () => {
      alive = false;
    };
  }, [getAccessToken, conversationId]);

  if (projects.length === 0) {
    return (
      <Link className="project-picker-empty" to="/settings#projects-title" title="प्रोजेक्ट बनाएँ">
        प्रोजेक्ट बनाएँ
      </Link>
    );
  }

  async function onChange(next: string): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await setConversationProject(token, conversationId, next === "" ? null : next);
      setValue(next);
      setMsg(next === "" ? "प्रोजेक्ट से हटाया।" : "प्रोजेक्ट में जोड़ा।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "बदला नहीं जा सका।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="project-picker" title="प्रोजेक्ट चुनें">
      <span className="sr-only">प्रोजेक्ट</span>
      <select value={value} onChange={(e) => void onChange(e.target.value)} disabled={busy} aria-label="प्रोजेक्ट चुनें">
        <option value="">कोई प्रोजेक्ट नहीं</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
      {msg !== null && <span className="sr-only" role="status">{msg}</span>}
    </label>
  );
}
