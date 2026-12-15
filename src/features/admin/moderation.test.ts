import { describe, expect, it } from "vitest";
import {
  addBlockedWordsSchema,
  blockedWordSchema,
  purgeMemberSchema,
  setMemberDeletedSchema,
  splitBlockedWords,
} from "./server";

describe("blocked word input", () => {
  it("splits on commas and new lines, trims, lowercases and drops repeats", () => {
    expect(splitBlockedWords(" Foo, bar\r\nBAZ ,,\n\nfoo\n")).toEqual(["foo", "bar", "baz"]);
    expect(splitBlockedWords(" , \n ")).toEqual([]);
  });

  it("accepts 1 to 40 characters after trimming and lowercasing", () => {
    expect(blockedWordSchema.parse("  ĐỊT Mẹ ")).toBe("địt mẹ");
    expect(blockedWordSchema.safeParse("   ").success).toBe(false);
    expect(blockedWordSchema.safeParse("x".repeat(40)).success).toBe(true);
    expect(blockedWordSchema.safeParse("x".repeat(41)).success).toBe(false);
  });

  it("needs between 1 and 100 words", () => {
    expect(addBlockedWordsSchema.safeParse({ words: [] }).success).toBe(false);
    expect(addBlockedWordsSchema.safeParse({ words: Array(101).fill("a") }).success).toBe(false);
    expect(addBlockedWordsSchema.parse({ words: ["A "] })).toEqual({ words: ["a"] });
  });
});

describe("member delete input", () => {
  it("needs a uuid, and for delete/restore a boolean", () => {
    const id = "6f1d6b0e-5a3e-4f4d-9a4e-0d8c1c1d2e3f";
    expect(setMemberDeletedSchema.safeParse({ id, deleted: true }).success).toBe(true);
    expect(setMemberDeletedSchema.safeParse({ id: "nope", deleted: true }).success).toBe(false);
    expect(setMemberDeletedSchema.safeParse({ id }).success).toBe(false);
    expect(purgeMemberSchema.safeParse({ id }).success).toBe(true);
    expect(purgeMemberSchema.safeParse({ id: "1; drop table members" }).success).toBe(false);
  });
});
