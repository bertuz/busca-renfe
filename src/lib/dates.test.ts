import { describe, expect, it } from "vitest";

import { addMonths, isIsoDate, monthGrid, nextWeekday, todayInSpain, toSpanishSlashDate } from "./dates";

describe("dates", () => {
  it("uses the Madrid calendar day, not the UTC day", () => {
    expect(todayInSpain(new Date("2026-12-06T23:30:00Z"))).toBe("2026-12-07");
  });

  it("validates real calendar dates only", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("20/12/2026")).toBe(false);
  });

  it("formats dates for the legacy Renfe web", () => {
    expect(toSpanishSlashDate("2026-12-20")).toBe("20/12/2026");
  });

  it("finds the next weekday, Monday based", () => {
    expect(nextWeekday("2026-12-07", 4)).toBe("2026-12-11");
    expect(nextWeekday("2026-12-11", 4)).toBe("2026-12-11");
  });

  it("adds months across years", () => {
    expect(addMonths("2026-12-06", 12)).toBe("2027-12-06");
  });

  it("builds a Monday-first month grid", () => {
    const grid = monthGrid("2026-12-01");
    expect(grid.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(grid.filter(Boolean)).toHaveLength(31);
  });
});
