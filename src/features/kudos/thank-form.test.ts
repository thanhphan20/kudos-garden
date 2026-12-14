import { describe, expect, it } from "vitest";
import { parseThankForm } from "./thank-form";

const recipient = "7b5ff90f-28f5-4cb2-9b36-27d609dd6103";

function form(fields: Record<string, string | Blob> = {}) {
  const formData = new FormData();
  Object.entries({ toMemberId: recipient, kind: "thanks", ...fields }).forEach(
    ([name, value]) => formData.set(name, value),
  );
  return formData;
}

describe("parseThankForm", () => {
  it.each(["thanks", "kudos", "shout"])("accepts %s", (kind) => {
    expect(parseThankForm(form({ kind, note: " Great work! " }))).toEqual({
      ok: true,
      data: { toMemberId: recipient, kind, note: "Great work!" },
    });
  });

  it("accepts an omitted or blank note", () => {
    for (const formData of [form(), form({ note: "  " })]) {
      expect(parseThankForm(formData)).toMatchObject({
        ok: true,
        data: { note: undefined },
      });
    }
  });

  it("accepts exactly 80 characters and rejects 81 before trimming", () => {
    const note = "x".repeat(80);
    expect(parseThankForm(form({ note }))).toMatchObject({
      ok: true,
      data: { note },
    });
    expect(parseThankForm(form({ note: `${note} ` }))).toEqual({
      ok: false,
      error: "Keep the note to 80 characters.",
    });
  });

  it.each(["", "invalid-id"])(
    "rejects an invalid recipient (%j)",
    (toMemberId) => {
      expect(parseThankForm(form({ toMemberId }))).toEqual({
        ok: false,
        error: "Choose someone to thank.",
      });
    },
  );

  it("rejects an unknown kind", () => {
    expect(parseThankForm(form({ kind: "shout-out" }))).toEqual({
      ok: false,
      error: "Choose a kind of thanks.",
    });
  });

  it("rejects a file as a note", () => {
    expect(parseThankForm(form({ note: new Blob(["Hello"]) }))).toEqual({
      ok: false,
      error: "Enter a note as text.",
    });
  });
});
