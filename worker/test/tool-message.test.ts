import { describe, expect, it } from "vitest";
import { toolMessage } from "../src/routes/gmail-turn";

describe("toolMessage", () => {
  it("MCP content ke text blocks jodta hai", () => {
    expect(toolMessage({ content: [{ type: "text", text: "Missing required field: title" }] })).toBe("Missing required field: title");
  });
  it("khaali ya ajeeb data par khaali string", () => {
    expect(toolMessage(null)).toBe("");
    expect(toolMessage({ content: [{ type: "image" }] })).toBe("");
  });
  it("160 akshar par kaat deta hai", () => {
    expect(toolMessage({ content: [{ type: "text", text: "a".repeat(400) }] }).length).toBe(160);
  });
});
