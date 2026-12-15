import { describe, expect, it } from "vitest";
import { bannerLetters } from "./banner-text";

describe("bannerLetters", () => {
  it("truncates legacy text after 24 graphemes, keeping Vietnamese marks together", () => {
    const letters = bannerLetters(
      "A".repeat(22) + "O\u031B\u0301U\u031B\u0323!",
    );
    expect(letters).toHaveLength(24);
    expect(letters.slice(-2)).toEqual(["Ớ", "Ự"]);
  });

  it("lays out legacy line breaks and runs of whitespace on one line", () => {
    expect(bannerLetters("  Đẹp\n\t quá  ").join("")).toBe("Đẹp quá");
  });

  it("keeps joined emoji together at the truncation boundary", () => {
    expect(bannerLetters("A".repeat(23) + "👩🏽‍🌾!").at(-1)).toBe("👩🏽‍🌾");
  });
});
