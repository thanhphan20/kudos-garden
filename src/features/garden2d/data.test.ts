import { describe, expect, it } from "vitest";
import {
  filterByGiver,
  groupKudosByMember,
  startOfUtcWeek,
  type GardenKudos,
} from "./data";

const first: GardenKudos = {
  id: "first",
  to_member: "nia",
  from_member: "sam",
  note: null,
  flower: {},
  created_at: "2026-12-12T12:00:00Z",
};
const second: GardenKudos = {
  ...first,
  id: "second",
  from_member: "eli",
  created_at: "2026-12-13T12:00:00+07:00",
};
const third: GardenKudos = {
  ...second,
  id: "third",
  to_member: "eli",
  from_member: "sam",
};

describe("garden data", () => {
  it("groups flowers by recipient and orders each plot newest first", () => {
    const input = [first, second, third];
    const plots = groupKudosByMember(input);
    expect(plots.get("nia")).toEqual([second, first]);
    expect(plots.get("eli")).toEqual([third]);
    expect(plots.has("sam")).toBe(false);
    expect(input).toEqual([first, second, third]);
  });

  it("filters by giver ID without changing order", () => {
    const flowers = [third, second, first];
    expect(filterByGiver(flowers, "sam")).toEqual([third, first]);
    expect(filterByGiver(flowers, "")).toEqual(flowers);
    expect(filterByGiver(flowers, "other")).toEqual([]);
  });

  it("starts the week on Monday in UTC", () => {
    expect(startOfUtcWeek(new Date("2026-12-14T06:59:00+07:00"))).toBe(
      Date.parse("2026-12-07T00:00:00Z"),
    );
    expect(startOfUtcWeek(new Date("2026-12-14T07:00:00+07:00"))).toBe(
      Date.parse("2026-12-14T00:00:00Z"),
    );
  });
});
