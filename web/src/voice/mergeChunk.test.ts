import { describe, it, expect } from "vitest";
import { mergeChunk } from "./LiveSpeechButton";

describe("mergeChunk", () => {
  it("cumulative growth does not duplicate", () => {
    let t = "";
    for (const c of ["मेरा", "मेरा नाम", "मेरा नाम राजा"]) t = mergeChunk(t, c);
    expect(t).toBe("मेरा नाम राजा");
  });
  it("repeated chunk is not doubled", () => {
    expect(mergeChunk("मेरा नाम", "मेरा नाम")).toBe("मेरा नाम");
  });
  it("new words are appended with a space", () => {
    expect(mergeChunk("मेरा नाम", "राजा सैनी")).toBe("मेरा नाम राजा सैनी");
  });
  it("overlap at the boundary is merged", () => {
    expect(mergeChunk("मेरा नाम राजा", "नाम राजा सैनी")).toBe("मेरा नाम राजा सैनी");
  });
});
