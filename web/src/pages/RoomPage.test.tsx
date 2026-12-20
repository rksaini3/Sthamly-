// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getRoomApi = vi.fn();
const joinRoomApi = vi.fn();
const roundRoomApi = vi.fn();
const verdictRoomApi = vi.fn();

vi.mock("../api/client", () => ({
  getRoomApi: (...a: unknown[]) => getRoomApi(...a),
  joinRoomApi: (...a: unknown[]) => joinRoomApi(...a),
  roundRoomApi: (...a: unknown[]) => roundRoomApi(...a),
  verdictRoomApi: (...a: unknown[]) => verdictRoomApi(...a),
  reopenRoomApi: vi.fn(),
  sayRoomApi: vi.fn(),
  listCustomAgents: async () => ({ agents: [{ id: "a1", name: "Investor" }], plan: "free" }),
}));
// getAccessToken stable rehna chahiye (asli AuthProvider mein bhi), warna load() har render badalta hai.
const auth = { getAccessToken: async () => "tok" };
vi.mock("../auth/AuthProvider", () => ({ useAuth: () => auth }));

import { RoomPage } from "./RoomPage";

const member = (over: object = {}) => ({
  preview: false,
  room: { code: "c".repeat(24), topic: "Reliance ख़रीदें?", status: "open", rounds_done: 0, verdict: null, is_owner: true },
  members: [{ id: "m1", name: "Ravi", agent_name: "Investor", is_me: true }],
  messages: [],
  limits: { max_members: 3, max_agent_messages: 24, auto_messages: 6, turn_credits: 1, verdict_credits: 2 },
  ...over,
});

beforeEach(() => {
  getRoomApi.mockReset();
  joinRoomApi.mockReset().mockResolvedValue({ ok: true });
  roundRoomApi.mockReset().mockResolvedValue({ spoke: 1, stopped: null, agreed: false, agent_total: 1 });
  verdictRoomApi.mockReset();
});
afterEach(cleanup);

describe("RoomPage", () => {
  it("member nahi to vishay aur 'रूम में जुड़ें' dikhta hai, charcha nahi", async () => {
    getRoomApi.mockResolvedValueOnce({ preview: true, topic: "Reliance ख़रीदें?", status: "open", full: false, members: [{ name: "Ravi", agent_name: "Investor" }] });
    render(<RoomPage code={"c".repeat(24)} />);
    expect(await screen.findByText("Reliance ख़रीदें?")).toBeTruthy();
    const join = await screen.findByRole("button", { name: "रूम में जुड़ें" });
    getRoomApi.mockResolvedValue(member());
    fireEvent.click(join);
    await waitFor(() => expect(joinRoomApi).toHaveBeenCalledWith("tok", "c".repeat(24), null));
  });

  it("bhara hua room: join button nahi", async () => {
    getRoomApi.mockResolvedValueOnce({ preview: true, topic: "T", status: "open", full: true, members: [] });
    render(<RoomPage code={"c".repeat(24)} />);
    expect(await screen.findByText("रूम भर गया है।")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "रूम में जुड़ें" })).toBeNull();
  });

  it("member: invite link, agent sandesh aur 'अगली बारी' (credit ke saath)", async () => {
    getRoomApi.mockResolvedValue(
      member({ messages: [{ seq: 1, role: "agent", speaker: "Investor", content: "मेरी राय ठीक है", mine: false }] }),
    );
    render(<RoomPage code={"c".repeat(24)} />);
    expect(await screen.findByText("मेरी राय ठीक है")).toBeTruthy();
    const wa = screen.getByRole("link", { name: "WhatsApp पर भेजें" }) as HTMLAnchorElement;
    expect(wa.href).toContain("https://wa.me/?text=");
    expect(decodeURIComponent(wa.href)).toContain("/room/" + "c".repeat(24));
    const next = screen.getByRole("button", { name: /अगली बारी \(1 क्रेडिट\)/ });
    fireEvent.click(next);
    await waitFor(() => expect(roundRoomApi).toHaveBeenCalledWith("tok", "c".repeat(24)));
  });

  it("nishkarsh tab tak band jab tak 2 agent-jawab na hon", async () => {
    getRoomApi.mockResolvedValue(member());
    render(<RoomPage code={"c".repeat(24)} />);
    const btn = await screen.findByRole("button", { name: /निष्कर्ष निकालें/ });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it("shuruaat: 'शुरू करें (ऑटो)' dikhta hai aur dabane par debate + verdict chalta hai", async () => {
    getRoomApi.mockResolvedValue(member());
    roundRoomApi
      .mockResolvedValueOnce({ spoke: 1, stopped: null, agreed: false, agent_total: 1 })
      .mockResolvedValueOnce({ spoke: 1, stopped: null, agreed: true, agent_total: 2 });
    render(<RoomPage code={"c".repeat(24)} />);
    const start = await screen.findByRole("button", { name: /शुरू करें \(ऑटो, ~8 क्रेडिट\)/ });
    fireEvent.click(start);
    await waitFor(() => expect(roundRoomApi).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(verdictRoomApi).toHaveBeenCalledWith("tok", "c".repeat(24)));
  });

  it("band room: nishkarsh card aur 'शेयर करें', control nahi", async () => {
    getRoomApi.mockResolvedValue(member({ room: { code: "c".repeat(24), topic: "T", status: "closed", rounds_done: 1, verdict: "फ़ैसला: रुकें।", is_owner: true } }));
    render(<RoomPage code={"c".repeat(24)} />);
    expect(await screen.findByText("फ़ैसला: रुकें।")).toBeTruthy();
    expect(screen.getByRole("button", { name: "शेयर करें" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /अगली बारी/ })).toBeNull();
  });
});
