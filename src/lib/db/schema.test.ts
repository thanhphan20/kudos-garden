import { describe, expect, it } from "vitest";
import { kindEnum } from "./schema";

describe("kudos kind enum", () => {
  it("contains the supported kinds", () => {
    expect(kindEnum.enumValues).toEqual(["thanks", "kudos", "shout"]);
  });
});
