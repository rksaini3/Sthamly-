// Sthamly AI web: Team/Enterprise sangathan ka page (/team).
// Sangathan banao, sadasya dekho, bhoomika badlo, sadasya hatao. Niyam worker mein hain; yahan sirf dikhane ki jaanch hai.

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  OrgError,
  addOrgMember,
  changeOrgMemberRole,
  createOrg,
  createOrgInvite,
  deleteOrgInvite,
  getOrg,
  getOrgAudit,
  getOrgUsage,
  listOrgInvites,
  setOrgMemberCap,
  lookupOrgMemberByEmail,
  removeOrgMember,
  transferOrgOwner,
  type AuditEntry,
  type MemberUsage,
  type OrgInvite,
  type OrgMember,
  type OrgRole,
  type OrgState,
  type SeatType,
  listKnowledgeFiles,
  addKnowledgeFile,
  deleteKnowledgeFile,
  type KnowledgeFile,
} from "../api/org";
import { extractPdfText } from "../lib/pdfText";
import { useAuth } from "../auth/AuthProvider";
import "./TeamPage.css";

const ROLE_LABEL: Record<OrgRole, string> = {
  owner: "मालिक",
  admin: "एडमिन",
  manager: "मैनेजर",
  member: "सदस्य",
};

const SEAT_LABEL: Record<SeatType, string> = { standard: "Standard", pro: "Pro" };
const NAME_MAX = 120;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Worker ke niyam ka aaina: owner sab badal sakta hai (owner ko chhodkar); admin manager/member; baaki kuch nahi.
function canManageTarget(myRole: OrgRole, target: OrgRole): boolean {
  if (target === "owner") return false;
  if (myRole === "owner") return true;
  if (myRole === "admin") return target === "manager" || target === "member";
  return false;
}

function assignableRoles(myRole: OrgRole): OrgRole[] {
  if (myRole === "owner") return ["admin", "manager", "member"];
  if (myRole === "admin") return ["manager", "member"];
  return [];
}

const AUDIT_LABEL: Record<string, string> = {
  member_added: "सदस्य जुड़ा",
  member_role_changed: "भूमिका बदली",
  member_removed: "सदस्य हटाया",
  member_left: "सदस्य ने संगठन छोड़ा",
  owner_transferred: "मालिकाना हक़ बदला",
  cap_changed: "₹ सीमा बदली",
  invite_created: "Invite link बना",
  invite_deleted: "Invite रद्द हुआ",
  invite_accepted: "Invite से सदस्य जुड़ा",
};

// Ek sadasya ki seema ki row: input + save. Seema khatam ho to "रुका हुआ" dikhta hai.
function CapRow({
  usage,
  disabled,
  onSave,
  onError,
}: {
  usage: MemberUsage;
  disabled: boolean;
  onSave: (cap: number | null) => void;
  onError: (msg: string | null) => void;
}) {
  const [value, setValue] = useState(usage.monthly_cap_inr === null ? "" : String(usage.monthly_cap_inr));
  const capped = usage.monthly_cap_inr !== null && usage.spend_inr >= usage.monthly_cap_inr;
  function save(): void {
    const trimmed = value.trim();
    if (trimmed === "") return onSave(null);
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0) {
      onError("सीमा ₹0 या उससे ज़्यादा हो।");
      return;
    }
    onSave(n);
  }
  return (
    <tr>
      <td title={usage.user_id}>{usage.user_id.slice(0, 8)}…{capped ? " (रुका हुआ)" : ""}</td>
      <td>{usage.credits_spent}</td>
      <td>{usage.ai_requests}</td>
      <td>{usage.api_calls}</td>
      <td>₹{usage.spend_inr.toFixed(2)}</td>
      <td>
        <input
          aria-label="मासिक सीमा ₹"
          inputMode="decimal"
          value={value}
          placeholder="कोई नहीं"
          onChange={(e) => setValue(e.target.value)}
          disabled={disabled}
          style={{ width: "6rem" }}
        />
        <button type="button" disabled={disabled} onClick={save}>सेव</button>
      </td>
    </tr>
  );
}

export function TeamPage() {
  const { getAccessToken } = useAuth();
  const [state, setState] = useState<OrgState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [memberId, setMemberId] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [foundName, setFoundName] = useState<string | null>(null);
  const [memberRole, setMemberRole] = useState<OrgRole>("member");
  const [memberSeat, setMemberSeat] = useState<SeatType>("standard");
  const [invites, setInvites] = useState<OrgInvite[]>([]);
  const [inviteRole, setInviteRole] = useState<OrgRole>("member");
  const [inviteSeat, setInviteSeat] = useState<SeatType>("standard");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [usage, setUsage] = useState<MemberUsage[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [knowledge, setKnowledge] = useState<KnowledgeFile[]>([]);
  const [knowledgeCanManage, setKnowledgeCanManage] = useState(false);
  const [knowledgeNote, setKnowledgeNote] = useState<string | null>(null);

  async function run(action: (token: string) => Promise<OrgState>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new OrgError(401, "पहले लॉग-इन करें।");
      setState(await action(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void run((token) => getOrg(token));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!state?.org) return;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await listKnowledgeFiles(token);
        setKnowledge(res.files);
        setKnowledgeCanManage(res.can_manage);
      } catch {
        // list na aaye to khali dikhega; upar ka error banner nahi badlega.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.org?.id]);

  async function onKnowledgeFile(file: File): Promise<void> {
    setBusy(true);
    setError(null);
    setKnowledgeNote("फ़ाइल पढ़ी जा रही है…");
    try {
      const token = await getAccessToken();
      if (!token) throw new OrgError(401, "पहले लॉग-इन करें।");
      let text: string;
      if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
        const result = await extractPdfText(file);
        if (result.scanned) {
          throw new OrgError(400, "यह स्कैन की गई PDF है; अभी text वाली PDF, TXT या MD फ़ाइल अपलोड करें।");
        }
        text = result.text;
      } else {
        text = await file.text();
      }
      await addKnowledgeFile(token, file.name, text);
      const res = await listKnowledgeFiles(token);
      setKnowledge(res.files);
      setKnowledgeCanManage(res.can_manage);
      setKnowledgeNote(`"${file.name}" जुड़ गई।`);
    } catch (err) {
      setKnowledgeNote(null);
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteKnowledge(id: string): Promise<void> {
    if (!window.confirm("यह फ़ाइल संगठन से हटाएँ?")) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new OrgError(401, "पहले लॉग-इन करें।");
      await deleteKnowledgeFile(token, id);
      const res = await listKnowledgeFiles(token);
      setKnowledge(res.files);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  const canInvite = state?.my_role === "owner" || state?.my_role === "admin";
  useEffect(() => {
    if (!canInvite) return;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (token) setInvites((await listOrgInvites(token)).invites);
        if (token) setUsage((await getOrgUsage(token)).usage);
        if (token) setAudit((await getOrgAudit(token)).entries);
      } catch {
        // list na aaye to khali dikhega; error upar ke banner mein nahi.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canInvite, state?.org?.id]);

  async function onCreateInvite(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new OrgError(401, "पहले लॉग-इन करें।");
      const created = await createOrgInvite(token, inviteRole, inviteSeat);
      setInviteLink(`${window.location.origin}/join?token=${created.token}`);
      setInvites((await listOrgInvites(token)).invites);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteInvite(id: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new OrgError(401, "पहले लॉग-इन करें।");
      await deleteOrgInvite(token, id);
      setInvites((await listOrgInvites(token)).invites);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  if (!state) {
    return (
      <main className="team-page">
        <h1>Team</h1>
        {error ? <p className="team-error" role="alert">{error}</p> : <p>लोड हो रहा है…</p>}
      </main>
    );
  }

  if (!state.org) {
    function onCreate(e: FormEvent<HTMLFormElement>): void {
      e.preventDefault();
      const name = orgName.trim();
      if (name.length < 1 || name.length > NAME_MAX) {
        setError(`संगठन का नाम 1 से ${NAME_MAX} अक्षर का हो।`);
        return;
      }
      void run((token) => createOrg(token, name));
    }
    return (
      <main className="team-page">
        <h1>Team बनाएँ</h1>
        <p className="team-muted">एक संगठन बनाएँ और अपनी टीम के सदस्य जोड़ें। एक यूज़र एक ही संगठन में रह सकता है।</p>
        <form className="team-card" onSubmit={onCreate}>
          <label htmlFor="org-name">संगठन का नाम</label>
          <input id="org-name" value={orgName} maxLength={NAME_MAX} onChange={(e) => setOrgName(e.target.value)} disabled={busy} />
          <button type="submit" disabled={busy}>संगठन बनाएँ</button>
        </form>
        {error ? <p className="team-error" role="alert">{error}</p> : null}
        <p className="team-muted"><Link to="/plans">प्लान देखें</Link></p>
      </main>
    );
  }

  const org = state.org;
  const myRole: OrgRole = state.my_role ?? "member";
  const members: OrgMember[] = state.members ?? [];
  const seatsUsed = state.seats_used ?? members.length;
  const quotaZero = org.seat_quota === 0;

  async function onFindByEmail(): Promise<void> {
    const email = memberEmail.trim();
    if (!email) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new OrgError(401, "पहले लॉग-इन करें।");
      const found = await lookupOrgMemberByEmail(token, email);
      setMemberId(found.user_id);
      setFoundName(found.display_name);
    } catch (err) {
      setFoundName(null);
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  function onAdd(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const id = memberId.trim();
    if (!UUID_RE.test(id)) {
      setError("सदस्य का यूज़र ID सही नहीं है।");
      return;
    }
    void run((token) => addOrgMember(token, id, memberRole, memberSeat)).then(() => setMemberId(""));
  }

  return (
    <main className="team-page">
      <h1>{org.name}</h1>
      <p className="team-muted">
        आपकी भूमिका: {ROLE_LABEL[myRole]} · सीट {seatsUsed} / {org.seat_quota}
      </p>
      {quotaZero ? (
        <p className="team-note">अभी सीट की सीमा 0 है। भुगतान जुड़ने के बाद सदस्य जोड़े जा सकेंगे।</p>
      ) : null}

      {error ? <p className="team-error" role="alert">{error}</p> : null}

      <section className="team-card">
        <h2>सदस्य</h2>
        <ul className="team-members">
          {members.map((m) => {
            const editable = canManageTarget(myRole, m.role);
            return (
              <li key={m.user_id} className="team-member">
                <span className="team-member-id" title={m.user_id}>{m.user_id.slice(0, 8)}…</span>
                <span className="team-muted">{SEAT_LABEL[m.seat_type]}</span>
                {editable ? (
                  <select
                    aria-label="भूमिका बदलें"
                    value={m.role}
                    disabled={busy}
                    onChange={(e) => void run((token) => changeOrgMemberRole(token, m.user_id, e.target.value as OrgRole))}
                  >
                    <option value={m.role}>{ROLE_LABEL[m.role]}</option>
                    {assignableRoles(myRole)
                      .filter((r) => r !== m.role)
                      .map((r) => (
                        <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                      ))}
                  </select>
                ) : (
                  <span className="team-muted">{ROLE_LABEL[m.role]}</span>
                )}
                {state.my_role === "owner" && m.role !== "owner" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (!window.confirm("इस सदस्य को मालिक बनाएँ? आप एडमिन बन जाएँगे।")) return;
                      void run((token) => transferOrgOwner(token, m.user_id));
                    }}
                  >
                    मालिक बनाएँ
                  </button>
                ) : null}
                {editable ? (
                  <button
                    type="button"
                    className="team-remove"
                    disabled={busy}
                    onClick={() => {
                      if (!window.confirm("इस सदस्य को संगठन से हटाएँ?")) return;
                      void run((token) => removeOrgMember(token, m.user_id));
                    }}
                  >
                    हटाएँ
                  </button>
                ) : null}
                {state.my_user_id === m.user_id && myRole !== "owner" ? (
                  <button
                    type="button"
                    className="team-remove"
                    disabled={busy}
                    onClick={() => {
                      if (!window.confirm("क्या आप संगठन छोड़ना चाहते हैं?")) return;
                      void run((token) => removeOrgMember(token, m.user_id));
                    }}
                  >
                    संगठन छोड़ें
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {canInvite && usage.length > 0 ? (
        <section className="team-card">
          <h2>इस महीने का usage</h2>
          <p className="team-muted">हर सदस्य का कुल काम, credits, AI अनुरोध, कुल ₹ खर्च (AI और API) और ₹ सीमा।</p>
          <table className="team-usage">
            <thead>
              <tr>
                <th>सदस्य</th>
                <th>Credits</th>
                <th>AI अनुरोध</th>
                <th>API calls</th>
                <th>खर्च ₹</th>
                <th>सीमा ₹</th>
              </tr>
            </thead>
            <tbody>
              {usage.map((u) => (
                <CapRow
                  key={u.user_id}
                  usage={u}
                  disabled={busy || u.user_id === state.my_user_id}
                  onSave={(cap) => void run((token) => setOrgMemberCap(token, u.user_id, cap))}
                  onError={setError}
                />
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {canInvite && audit.length > 0 ? (
        <section className="team-card">
          <h2>गतिविधि (audit log)</h2>
          <ul className="team-members">
            {audit.map((a, i) => (
              <li key={i} className="team-member">
                <span>{AUDIT_LABEL[a.action] ?? a.action}</span>
                <span className="team-muted">{a.actor_user_id ? a.actor_user_id.slice(0, 8) : "—"}</span>
                <span className="team-muted">{new Date(a.created_at).toLocaleString("hi-IN")}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canInvite ? (
        <section className="team-card">
          <h2>Invite link</h2>
          <p className="team-muted">इस link से कोई भी सदस्य बन सकता है। Link 7 दिन में खत्म होता है और एक ही बार चलता है।</p>
          <div className="team-row">
            <select aria-label="भूमिका" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as OrgRole)} disabled={busy || quotaZero}>
              {assignableRoles(myRole).map((r) => (
                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
              ))}
            </select>
            <select aria-label="सीट" value={inviteSeat} onChange={(e) => setInviteSeat(e.target.value as SeatType)} disabled={busy || quotaZero}>
              <option value="standard">Standard</option>
              <option value="pro">Pro</option>
            </select>
            <button type="button" disabled={busy || quotaZero} onClick={() => void onCreateInvite()}>Link बनाएँ</button>
          </div>
          {inviteLink ? (
            <p className="team-muted">
              यह link कॉपी करें (सिर्फ़ एक बार दिखेगा): <code className="team-link">{inviteLink}</code>
              <button type="button" onClick={() => void navigator.clipboard?.writeText(inviteLink).catch(() => undefined)}>कॉपी</button>
            </p>
          ) : null}
          {invites.length > 0 ? (
            <ul className="team-members">
              {invites.map((inv) => (
                <li key={inv.id} className="team-member">
                  <span className="team-muted">{ROLE_LABEL[inv.role]} · {SEAT_LABEL[inv.seat_type]}</span>
                  <span className="team-muted">{new Date(inv.expires_at).toLocaleDateString("hi-IN")} तक</span>
                  <button type="button" className="team-remove" disabled={busy} onClick={() => void onDeleteInvite(inv.id)}>रद्द करें</button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <section className="team-card">
        <h2>टीम की फ़ाइलें</h2>
        <p className="team-muted">
          ब्रांड गाइड, नोट्स या कीमतों की PDF, TXT या MD फ़ाइलें एक बार जोड़ें। सदस्य के सवाल पर सिर्फ़ मिलते-जुलते हिस्से AI को जाते हैं।
        </p>
        {knowledgeCanManage ? (
          <input
            type="file"
            aria-label="फ़ाइल चुनें"
            accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void onKnowledgeFile(file);
            }}
          />
        ) : null}
        {knowledgeNote ? <p className="team-muted" role="status">{knowledgeNote}</p> : null}
        {knowledge.length > 0 ? (
          <ul className="team-members">
            {knowledge.map((f) => (
              <li key={f.id} className="team-member">
                <span>{f.name}</span>
                <span className="team-muted">{f.chunk_count} हिस्से</span>
                {knowledgeCanManage ? (
                  <button type="button" className="team-remove" disabled={busy} onClick={() => void onDeleteKnowledge(f.id)}>
                    हटाएँ
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="team-muted">अभी कोई फ़ाइल नहीं है।</p>
        )}
      </section>

      {assignableRoles(myRole).length > 0 ? (
        <form className="team-card" onSubmit={onAdd}>
          <h2>सदस्य जोड़ें</h2>
          <label htmlFor="member-email">ईमेल से खोजें</label>
          <div className="team-row">
            <input id="member-email" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} disabled={busy || quotaZero} placeholder="naam@example.com" />
            <button type="button" disabled={busy || quotaZero || !memberEmail.trim()} onClick={() => void onFindByEmail()}>ढूँढें</button>
          </div>
          {foundName !== null || memberId ? <p className="team-muted">मिला: {foundName ?? "नाम नहीं"} ({memberId.slice(0, 8)}…)</p> : null}
          <label htmlFor="member-id">यूज़र ID (UUID)</label>
          <input id="member-id" value={memberId} onChange={(e) => setMemberId(e.target.value)} disabled={busy || quotaZero} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
          <label htmlFor="member-role">भूमिका</label>
          <select id="member-role" value={memberRole} onChange={(e) => setMemberRole(e.target.value as OrgRole)} disabled={busy || quotaZero}>
            {assignableRoles(myRole).map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
          <label htmlFor="member-seat">सीट का प्रकार</label>
          <select id="member-seat" value={memberSeat} onChange={(e) => setMemberSeat(e.target.value as SeatType)} disabled={busy || quotaZero}>
            <option value="standard">Standard</option>
            <option value="pro">Pro</option>
          </select>
          <button type="submit" disabled={busy || quotaZero}>सदस्य जोड़ें</button>
        </form>
      ) : null}
    </main>
  );
}
