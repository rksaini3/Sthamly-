// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { downloadOptionsFor } from "./ArtifactDownloads";

describe("downloadOptionsFor", () => {
  it("shows PNG 1x, PNG 2x, PDF, HTML and files for a normal page, in Claude's order", () => {
    const ids = downloadOptionsFor("<!doctype html><html><head><title>x</title></head><body>hi</body></html>").map((o) => o.id);
    expect(ids).toEqual(["png1", "png2", "pdf", "html", "zip"]);
  });
});
