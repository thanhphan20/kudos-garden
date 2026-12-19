import { beforeAll, describe, expect, it, vi } from "vitest";
import { THEME_IDS } from "../themes";
import type { FLORA as Flora } from "./scenery";

let FLORA: typeof Flora;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  ({ FLORA } = await import("./scenery"));
});

describe("FLORA", () => {
  it("covers every theme, and farm keeps its own look", () => {
    for (const id of THEME_IDS) expect(id in FLORA).toBe(true);
    expect(FLORA.farm).toBeNull();
  });
});
