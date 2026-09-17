import { describe, it, expect } from "vitest";
import { MELBOURNE_HALF_TEMPLATE_SESSIONS } from "@/db/seed-data/melbourne-half-template";

const byOffset = new Map(MELBOURNE_HALF_TEMPLATE_SESSIONS.map((s) => [s.dayOffset, s]));

describe("Melbourne template — day offsets", () => {
  it("has exactly one session per day, 0 through 55, with no gaps or duplicates", () => {
    expect(MELBOURNE_HALF_TEMPLATE_SESSIONS).toHaveLength(56);
    const offsets = MELBOURNE_HALF_TEMPLATE_SESSIONS.map((s) => s.dayOffset).sort((a, b) => a - b);
    expect(offsets).toEqual(Array.from({ length: 56 }, (_, i) => i));
  });
});

describe("Melbourne template — 18 Sep to 10 Oct return-to-training revision", () => {
  it("keeps the Mon cycle / Tue run / Wed cycle / Thu run / Fri weights / Sat optional / Sun long-run cadence for the two full revised weeks", () => {
    // Week 6: dayOffset 35 (Mon 21 Sep) .. 41 (Sun 27 Sep)
    // Week 7: dayOffset 42 (Mon 28 Sep) .. 48 (Sun 4 Oct)
    for (const weekStart of [35, 42]) {
      const [mon, tue, wed, thu, fri, sat, sun] = [0, 1, 2, 3, 4, 5, 6].map((i) => byOffset.get(weekStart + i)!);
      expect(mon.sessionType).toBe("cycle");
      expect(tue.sessionType).toBe("run");
      expect(wed.sessionType).toBe("cycle");
      expect(thu.sessionType).toBe("run");
      expect(fri.sessionType).toBe("strength");
      expect(sat.sessionType).toBe("cycle");
      expect(sat.isOptional).toBe(true);
      expect(sun.sessionType).toBe("run");
    }
  });

  it("makes race-week Friday mobility instead of weights", () => {
    const raceWeekFriday = byOffset.get(53)!; // Fri 9 Oct
    expect(raceWeekFriday.sessionType).toBe("mobility");
  });

  it("keeps every Saturday from 19 Sep through race week optional", () => {
    for (const offset of [33, 40, 47]) {
      expect(byOffset.get(offset)!.isOptional).toBe(true);
    }
  });

  it("returns to running on 20 Sep at 11 km, not the originally planned 15 km", () => {
    const sunday20Sep = byOffset.get(34)!;
    expect(sunday20Sep.title).toBe("Return-to-running long run");
    expect(sunday20Sep.plannedDistanceMeters).toBe(11000);
    expect(sunday20Sep.outdoorInstructions).toMatch(/10–12 km/);
  });

  it("stores the 22 Sep quality session as 3 x 1.5 km structured repeat steps", () => {
    const tuesday22Sep = byOffset.get(36)!;
    expect(tuesday22Sep.sessionType).toBe("run");
    expect(tuesday22Sep.runSubtype).toBe("intervals");
    const repeatStep = tuesday22Sep.steps?.find((s) => s.stepType === "repeat");
    expect(repeatStep?.repeatCount).toBe(3);
    const workStep = tuesday22Sep.steps?.find((s) => s.stepType === "work");
    expect(workStep?.distanceMeters).toBe(1500);
    expect(workStep?.targetPaceMinSecondsPerKm).toBe(335); // 5:35/km
    expect(workStep?.targetPaceMaxSecondsPerKm).toBe(340); // 5:40/km
  });

  it("stores 29 Sep and 6 Oct goal-pace sessions as structured warm-up/work/cool-down steps", () => {
    const tuesday29Sep = byOffset.get(43)!;
    expect(tuesday29Sep.steps?.map((s) => s.stepType)).toEqual(["warmup", "work", "cooldown"]);
    expect(tuesday29Sep.steps?.find((s) => s.stepType === "work")?.distanceMeters).toBe(6000);

    const tuesday6Oct = byOffset.get(50)!;
    expect(tuesday6Oct.steps?.map((s) => s.stepType)).toEqual(["warmup", "work", "cooldown"]);
    expect(tuesday6Oct.steps?.find((s) => s.stepType === "work")?.distanceMeters).toBe(2000);
  });

  it("keeps 27 Sep at 16 km with the 17 km extension noted, not applied by default", () => {
    const sunday27Sep = byOffset.get(41)!;
    expect(sunday27Sep.plannedDistanceMeters).toBe(16000);
    expect(sunday27Sep.outdoorInstructions).toMatch(/17 km/);
  });

  it("replaces the originally planned 18 km run on 4 Oct with an 11 km taper run", () => {
    const sunday4Oct = byOffset.get(48)!;
    expect(sunday4Oct.title).toBe("Taper long run");
    expect(sunday4Oct.plannedDistanceMeters).toBe(11000);
    expect(sunday4Oct.plannedDistanceMeters).not.toBe(18000);
  });

  it("leaves race day (11 Oct) unchanged", () => {
    const raceDay = byOffset.get(55)!;
    expect(raceDay.title).toBe("Nike Melbourne Half Marathon");
    expect(raceDay.runSubtype).toBe("race");
    expect(raceDay.plannedDistanceMeters).toBe(21100);
    expect(raceDay.targetPaceMinSecondsPerKm).toBe(338); // 5:38/km
    expect(raceDay.targetPaceMaxSecondsPerKm).toBe(342); // 5:42/km
  });

  it("does not touch any day before 18 Sep (dayOffset < 32)", () => {
    // Spot-check a few pre-cutoff days retain their original values.
    expect(byOffset.get(28)!.title).toBe("Easy run"); // Mon 14 Sep
    expect(byOffset.get(30)!.plannedDistanceMeters).toBe(5000); // Wed 16 Sep, 5 km goal pace
    expect(byOffset.get(31)!.title).toBe("Optional recovery run"); // Thu 17 Sep
  });
});
