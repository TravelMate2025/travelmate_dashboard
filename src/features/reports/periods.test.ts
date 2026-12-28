import { describe, expect, it } from "vitest";
import { earnedNote, formatNaira } from "./money";
import { ALL_TIME_START, DEFAULT_PERIOD, HOME_PERIODS, periodRange, showsGrowth } from "./periods";

const FRIDAY = new Date(2026, 11, 25); // Fri 25 Dec 2026

describe("report periods", () => {
  it("opens on This Month and offers All time", () => {
    expect(DEFAULT_PERIOD).toBe("This Month");
    expect(HOME_PERIODS).toEqual(["This Week", "This Month", "This Year", "All time"]);
  });

  it("gives each period its dates and grouping", () => {
    expect(periodRange("This Week", FRIDAY)).toEqual({ start: "2026-12-21", end: "2026-12-25", groupBy: "day" });
    expect(periodRange("This Month", FRIDAY)).toEqual({ start: "2026-12-01", end: "2026-12-25", groupBy: "day" });
    expect(periodRange("This Year", FRIDAY)).toEqual({ start: "2026-01-01", end: "2026-12-25", groupBy: "month" });
    expect(periodRange("All time", FRIDAY)).toEqual({ start: ALL_TIME_START, end: "2026-12-25", groupBy: "month" });
  });

  it("hides growth for All time only", () => {
    expect([showsGrowth("This Month"), showsGrowth("All time")]).toEqual([true, false]);
  });
});

describe("money", () => {
  it("shows naira in full, never rounded", () => {
    expect(formatNaira(1016335)).toBe("₦1,016,335.00");
  });

  it("says how many flights still need their consolidator cost", () => {
    expect(earnedNote(0)).not.toMatch(/no consolidator cost/);
    expect(earnedNote(1)).toMatch(/1 flight booking in this period has no consolidator cost yet and isn't in this figure/);
    expect(earnedNote(3)).toMatch(/3 flight bookings in this period have no consolidator cost yet/);
    expect(earnedNote(0, 1)).toMatch(/1 paid flight booking isn't ticketed or refunded yet, so it isn't in this figure/);
    expect(earnedNote(0, 2)).toMatch(/2 paid flight bookings aren't ticketed or refunded yet, so they aren't/);
  });
});
