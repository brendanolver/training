import { describe, it, expect } from "vitest";
import {
  metersToKm,
  kmToMeters,
  formatDistanceKm,
  formatDuration,
  parseDurationToSeconds,
  calculatePaceSecondsPerKm,
  formatPace,
  formatPaceRange,
  parsePaceToSecondsPerKm,
  daysBetween,
  dateInTimezone,
} from "@/lib/units";
import { fromZonedTime } from "date-fns-tz";

describe("distance conversions", () => {
  it("converts metres to km", () => {
    expect(metersToKm(5000)).toBe(5);
    expect(metersToKm(8360)).toBe(8.36);
  });

  it("converts km to metres, rounding", () => {
    expect(kmToMeters(5)).toBe(5000);
    expect(kmToMeters(8.36)).toBe(8360);
  });

  it("formats distance for display", () => {
    expect(formatDistanceKm(5000)).toBe("5 km");
    expect(formatDistanceKm(21100)).toBe("21.1 km");
    expect(formatDistanceKm(null)).toBe("—");
  });
});

describe("duration formatting and parsing", () => {
  it("formats seconds as mm:ss under an hour", () => {
    expect(formatDuration(32 * 60 + 27)).toBe("32:27");
    expect(formatDuration(65)).toBe("1:05");
  });

  it("formats seconds as h:mm:ss over an hour", () => {
    expect(formatDuration(3600 + 4 * 60 + 5)).toBe("1:04:05");
  });

  it("parses mm:ss and h:mm:ss back to seconds", () => {
    expect(parseDurationToSeconds("32:27")).toBe(32 * 60 + 27);
    expect(parseDurationToSeconds("1:04:05")).toBe(3600 + 4 * 60 + 5);
  });

  it("returns null for unparsable duration text", () => {
    expect(parseDurationToSeconds("not a duration")).toBeNull();
  });
});

describe("pace calculation — the core planned-vs-actual number", () => {
  it("derives pace from duration and distance (never stored directly)", () => {
    // 24 Aug seed log: 8360 m in 54:05 (3245s) ~= 6:28/km
    const pace = calculatePaceSecondsPerKm(3245, 8360);
    expect(pace).not.toBeNull();
    expect(Math.round(pace!)).toBe(388); // 6:28/km = 388s/km
  });

  it("matches the 19 Aug seed log exactly: 1845s / 5km = 6:09/km", () => {
    const pace = calculatePaceSecondsPerKm(1845, 5000);
    expect(pace).toBe(369); // 6:09 = 369s
    expect(formatPace(pace)).toBe("6:09/km");
  });

  it("returns null when distance or duration is missing/zero", () => {
    expect(calculatePaceSecondsPerKm(null, 5000)).toBeNull();
    expect(calculatePaceSecondsPerKm(300, 0)).toBeNull();
    expect(calculatePaceSecondsPerKm(300, null)).toBeNull();
  });

  it("formats a pace range for structured session steps", () => {
    expect(formatPaceRange(345, 350)).toBe("5:45–5:50/km");
    expect(formatPaceRange(341, null)).toBe("5:41/km");
    expect(formatPaceRange(null, null)).toBe("—");
  });

  it("round-trips pace text parsing", () => {
    expect(parsePaceToSecondsPerKm("5:41")).toBe(341);
    expect(parsePaceToSecondsPerKm("5:41/km")).toBe(341);
  });
});

describe("timezone-correct workout timestamps", () => {
  it("keeps an early-morning Melbourne workout on the same calendar day it was logged", () => {
    // A 6:15am Melbourne run is 8:15pm UTC the *previous* day — naive UTC slicing
    // of the stored timestamp would silently move it to the wrong day (this is
    // exactly the bug the 24 Aug seed long run surfaced during manual QA).
    const performedAt = fromZonedTime("2026-08-24T06:15:00", "Australia/Melbourne");
    expect(performedAt.toISOString().slice(0, 10)).toBe("2026-08-23"); // raw UTC date — wrong for display/grouping
    expect(dateInTimezone(performedAt, "Australia/Melbourne")).toBe("2026-08-24"); // correct local date
  });

  it("round-trips a late-evening timestamp the same way", () => {
    const performedAt = fromZonedTime("2026-08-24T22:00:00", "Australia/Melbourne");
    expect(dateInTimezone(performedAt, "Australia/Melbourne")).toBe("2026-08-24");
  });
});

describe("daysBetween", () => {
  it("computes whole-day countdowns for the event date", () => {
    expect(daysBetween("2026-08-24", "2026-10-11")).toBe(48);
    expect(daysBetween("2026-10-11", "2026-10-11")).toBe(0);
    expect(daysBetween("2026-10-12", "2026-10-11")).toBe(-1);
  });
});
