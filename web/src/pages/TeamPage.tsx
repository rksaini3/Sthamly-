// Sthamly AI web: Team/Enterprise sangathan ka page (/team).
// Sangathan banao, sadasya dekho, bhoomika badlo, sadasya hatao. Niyam worker mein hain; yahan sirf dikhane ki jaanch hai.

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { OrgError, addOrgMember, lookupOrgMemberByEmail, changeOrgMemberRole, createOrg, getOrg, removeOrgMember, type OrgMember, type OrgRole, type OrgState, type SeatType } from "../api/org";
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
              </li>
            );
          })}
        </ul>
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
