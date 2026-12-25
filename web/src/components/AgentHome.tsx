// Home par ab sirf apne agents: chunna, naya banana, edit aur share. Saath mein WhatsApp payment reminder ka card.

import { useEffect, useState } from "react";
import { useLang } from "../lib/langContext";
import { listCustomAgents, type CustomAgentItem } from "../api/client";
import { WHATSAPP_REMINDER_TOOL, type HomeTool } from "../lib/homeTools";
import { CustomAgentModal } from "./CustomAgentModal";
import "./RoleDashboard.css";

interface AgentHomeProps {
  getToken: () => Promise<string | null>;
  userId?: string;
  // Agent ke starter par: us agent ke nirdesh ke saath sawal chat mein jaata hai.
  onAskAgent: (text: string, agentId?: string) => void;
  // Chuna hua agent chat ko batate hain, taaki khud likhe sawal par bhi wahi agent jawab de.
  onSelectAgent?: (agentId: string | null) => void;
  onPickTool: (tool: HomeTool) => void;
}

export function AgentHome({ getToken, userId, onAskAgent, onSelectAgent, onPickTool }: AgentHomeProps) {
  const { lang } = useLang();
  const [customOpen, setCustomOpen] = useState(false);
  const [customAgents, setCustomAgents] = useState<CustomAgentItem[]>([]);
  const [activeCustom, setActiveCustom] = useState<string | null>(null);
  const [editingAgent, setEditingAgent] = useState<CustomAgentItem | null>(null);
  const selectedAgent = customAgents.find((a) => a.id === activeCustom) ?? null;

  useEffect(() => {
    onSelectAgent?.(activeCustom);
  }, [activeCustom, onSelectAgent]);

  // Apne bane agent load karo, aur har badlav ke baad taaza list lo.
  async function reloadAgents() {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await listCustomAgents(token);
      setCustomAgents(res.agents);
    } catch {
      // Load na ho to tabs nahi dikhte; chat chalti rehti hai.
    }
  }
  useEffect(() => {
    void reloadAgents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return (
    <section className="role-dash" aria-label={lang === "en" ? "My agents" : "मेरे एजेंट"}>
      <div className="role-dash-head">
        {selectedAgent ? (
          <>
            <div className="role-dash-title">
              <span className="role-dash-name">{`${selectedAgent.name} ${lang === "en" ? "agent" : "एजेंट"}`}</span>
            </div>
            {!selectedAgent.shared && (
              <button
                type="button"
                className="role-dash-agent-more"
                aria-label={lang === "en" ? "Agent options" : "एजेंट के विकल्प"}
                onClick={() => setEditingAgent(selectedAgent)}
              >
                ⋯
              </button>
            )}
          </>
        ) : (
          <div className="role-dash-title">
            <span className="role-dash-name">{lang === "en" ? "My agents" : "मेरे एजेंट"}</span>
            <span className="role-dash-tag">{lang === "en" ? "Create an agent for your own work" : "अपने काम के हिसाब से एजेंट बनाएँ"}</span>
          </div>
        )}
      </div>

      <div className="role-dash-tabs">
        {customAgents.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={a.id === activeCustom}
            className={a.id === activeCustom ? "role-dash-tab role-dash-tab-active" : "role-dash-tab"}
            onClick={() => setActiveCustom(a.id)}
          >
            {a.name}
          </button>
        ))}
        <button type="button" className="role-dash-tab role-dash-tab-add" onClick={() => setCustomOpen(true)}>
          {lang === "en" ? "+ My agent" : "+ मेरा एजेंट"}
        </button>
      </div>

      <div className="role-dash-body">
        {selectedAgent && selectedAgent.starters.some((t) => t.trim()) && (
          <div className="role-dash-actions">
            {selectedAgent.starters.filter((t) => t.trim()).map((text, i) => (
              <button key={i} type="button" className="role-dash-action" onClick={() => onAskAgent(text, selectedAgent.id)}>
                <span className="role-dash-action-title">{text}</span>
              </button>
            ))}
          </div>
        )}

        <div className="role-dash-actions">
          <button type="button" className="role-dash-action" onClick={() => onPickTool(WHATSAPP_REMINDER_TOOL)}>
            <span className="role-dash-action-title">{WHATSAPP_REMINDER_TOOL.title[lang]}</span>
            <span className="role-dash-action-hint">{WHATSAPP_REMINDER_TOOL.hint[lang]}</span>
          </button>
        </div>
      </div>

      {editingAgent && (
        <CustomAgentModal
          lang={lang}
          agent={editingAgent}
          getToken={getToken}
          onClose={() => {
            setEditingAgent(null);
            void reloadAgents();
          }}
          onSaved={() => {
            setEditingAgent(null);
            void reloadAgents();
          }}
          onDeleted={(id) => {
            setActiveCustom((cur) => (cur === id ? null : cur));
            void reloadAgents();
          }}
        />
      )}

      {customOpen && (
        <CustomAgentModal
          lang={lang}
          getToken={getToken}
          onClose={() => {
            setCustomOpen(false);
            void reloadAgents();
          }}
          onSaved={(saved) => {
            setCustomOpen(false);
            setActiveCustom(saved.id);
            void reloadAgents();
          }}
        />
      )}
    </section>
  );
}
