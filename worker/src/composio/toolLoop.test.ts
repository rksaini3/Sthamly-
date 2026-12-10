import { describe, expect, it } from "vitest";
import { isWriteTool, looksLikeAppTask, mentionedToolkits, toFunctionDefs, validAppArgs } from "./toolLoop";

describe("isWriteTool", () => {
  it("read tools auto chalte hain", () => {
    expect(isWriteTool("GMAIL_FETCH_EMAILS")).toBe(false);
    expect(isWriteTool("GOOGLECALENDAR_LIST_EVENTS")).toBe(false);
    expect(isWriteTool("NOTION_SEARCH_PAGES")).toBe(false);
  });
  it("write tools pushti maangte hain, aur pehchan na ho to bhi", () => {
    expect(isWriteTool("GMAIL_SEND_EMAIL")).toBe(true);
    expect(isWriteTool("GOOGLECALENDAR_CREATE_EVENT")).toBe(true);
    expect(isWriteTool("NOTION_DELETE_BLOCK")).toBe(true);
    expect(isWriteTool("SOMEAPP_DO_THING")).toBe(true);
  });
});

describe("looksLikeAppTask", () => {
  it("connected app ka naam ya kaam wale shabd", () => {
    expect(looksLikeAppTask("calendar me kal ka event dikhao", ["googlecalendar"])).toBe(true);
    expect(looksLikeAppTask("notion ka page dhundo", ["notion"])).toBe(true);
  });
  it("aam sawal par app check nahi", () => {
    expect(looksLikeAppTask("नमस्ते, आप कैसे हो", ["notion"])).toBe(false);
  });
});

describe("toFunctionDefs", () => {
  it("tool ko function ke roop mein badalta hai, aur limit lagata hai", () => {
    const tools = Array.from({ length: 40 }, (_, i) => ({
      slug: `APP_T${i}`,
      description: "d",
      parameters: { type: "object", properties: {} },
      write: false,
    }));
    const defs = toFunctionDefs(tools) as Array<{ function: { name: string } }>;
    expect(defs.length).toBe(24);
    expect(defs[0]?.function.name).toBe("APP_T0");
  });
});

describe("mentionedToolkits", () => {
  it("chhote naam aur alias pakdta hai", () => {
    expect(mentionedToolkits("kal ki calendar dikhao", ["googlecalendar", "gmail"])).toEqual(["googlecalendar"]);
    expect(mentionedToolkits("मेरी जीमेल देखो", ["gmail"])).toEqual(["gmail"]);
  });
});

describe("validAppArgs", () => {
  it("object chahiye, array ya text nahi", () => {
    expect(validAppArgs({ a: 1 })).toEqual({ a: 1 });
    expect(validAppArgs([1])).toBeNull();
    expect(validAppArgs("x")).toBeNull();
  });
});
