import { describe, expect, it } from "vitest";
import { fitBannerText } from "./banner-text";

const options = {
  width: 24,
  height: 6,
  lineHeight: 1,
  minSize: 2,
  maxSize: 4,
  measure: (text: string, size: number) => Array.from(text).length * size,
};

describe("fitBannerText", () => {
  it("shrinks to fit whole words across the available lines", () => {
    expect(fitBannerText("  A warm\n  welcome  ", options)).toEqual({
      size: 3,
      lines: ["A warm", "welcome"],
    });
  });

  it("splits long words by code point and ellipsizes the last line", () => {
    expect(fitBannerText("🌷".repeat(200), { ...options, height: 5 })).toEqual({
      size: 2,
      lines: ["🌷".repeat(12), `${"🌷".repeat(11)}…`],
    });
  });
});
