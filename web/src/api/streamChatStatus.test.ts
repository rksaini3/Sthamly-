// streamChat: "status" event (thinking / searching) handler tak pahunchta hai, aur galat stage ignore hota hai।
import { afterEach, describe, expect, it, vi } from "vitest";
import { streamChat } from "./client";

function sseResponse(body: string): Response {
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream", "X-Conversation-Id": "c1" } });
}

describe("streamChat status events", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("status stages handler ko milte hain, delta ke saath", async () => {
    const body =
      'event: status\ndata: {"stage":"thinking"}\n\n' +
      'event: status\ndata: {"stage":"searching"}\n\n' +
      'event: status\ndata: {"stage":"bogus"}\n\n' +
      'event: delta\ndata: {"text":"नमस्ते"}\n\n' +
      'event: done\ndata: {"request_id":"r","provider":"p","model":"m","input_tokens":1,"output_tokens":1,"finish_reason":"stop"}\n\n';
    vi.stubGlobal("fetch", vi.fn(async () => sseResponse(body)));

    const stages: string[] = [];
    const deltas: string[] = [];
    await streamChat(
      "tok",
      { message: "aaj ka sona", conversationId: null, idempotencyKey: "k" },
      {
        onStatus: (s) => stages.push(s),
        onDelta: (t) => deltas.push(t),
        onDone: () => undefined,
      },
    );

    expect(stages).toEqual(["thinking", "searching"]);
    expect(deltas).toEqual(["नमस्ते"]);
  });
});
