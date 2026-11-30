import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildEdgeNotes, EDGE_NOTES_LIMIT, NOTES_TEMPLATE_PATH } from "../scripts/edge-notes";

const template = readFileSync(NOTES_TEMPLATE_PATH, "utf8");

describe("Edge certification notes", () => {
  it("has placeholders for the test account", () => {
    expect(template).toContain("{{TEST_EMAIL}}");
    expect(template).toContain("{{TEST_PASSWORD}}");
  });

  it("fills in the account and version and stays under Edge's limit", () => {
    const notes = buildEdgeNotes(template, {
      version: "v10.20.30",
      email: "a-fairly-long-reviewer-address@example.com",
      password: "a-long-test-password-1234567890",
    });
    expect(notes.startsWith("Release v10.20.30.\n\n")).toBe(true);
    expect(notes).toContain("Email: a-fairly-long-reviewer-address@example.com");
    expect(notes).not.toContain("{{");
    expect(notes.length).toBeLessThanOrEqual(EDGE_NOTES_LIMIT);
  });

  it("says the account is missing instead of leaving placeholders", () => {
    const notes = buildEdgeNotes(template, {});
    expect(notes).not.toContain("{{");
    expect(notes).toContain("not provided");
  });

  it("refuses notes over the limit", () => {
    expect(() => buildEdgeNotes("x".repeat(EDGE_NOTES_LIMIT + 1), {})).toThrow(/limit/);
  });
});
