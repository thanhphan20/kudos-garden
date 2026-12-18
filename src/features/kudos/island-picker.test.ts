import { describe, expect, it } from "vitest";
import { islandErrorMessage, needsIslandPick } from "./island-picker";

const two = [{}, {}];

describe("needsIslandPick", () => {
  it("is false without a member", () => expect(needsIslandPick(null, two)).toBe(false));
  it("is false with a single island", () =>
    expect(needsIslandPick({ island_chosen_at: null }, [{}])).toBe(false));
  it("is true with 2 islands and no choice yet", () => {
    expect(needsIslandPick({ island_chosen_at: null }, two)).toBe(true);
    expect(needsIslandPick({}, two)).toBe(true);
  });
  it("is false once chosen", () =>
    expect(needsIslandPick({ island_chosen_at: "2026-12-01T00:00:00Z" }, two)).toBe(false));
});

describe("islandErrorMessage", () => {
  it.each(["ISLAND_LIMIT", "BLOCKED_WORDS", "BANNED", "FORBIDDEN", "ISLAND_IS_MAIN", "ISLAND_HAS_MEMBERS"])(
    "maps %s",
    (code) => expect(islandErrorMessage(`${code}`)).not.toMatch(/Something went wrong/),
  );
  it("falls back", () => expect(islandErrorMessage("boom")).toMatch(/Something went wrong/));
});
