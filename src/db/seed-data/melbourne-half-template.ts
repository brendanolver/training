import { PACE } from "./paces";
import type { SeedSession, SeedStep } from "./types";

const WARMUP = (notes = "Easy jog + dynamic drills: leg swings, high knees, strides"): SeedStep => ({
  stepType: "warmup",
  durationSeconds: 600,
  targetPaceMinSecondsPerKm: PACE.easyMin,
  targetPaceMaxSecondsPerKm: PACE.easyMax,
  notes,
});

const COOLDOWN = (notes = "Easy jog, walk the last 2 minutes"): SeedStep => ({
  stepType: "cooldown",
  durationSeconds: 600,
  targetPaceMinSecondsPerKm: PACE.recoveryMin,
  targetPaceMaxSecondsPerKm: PACE.recoveryMax,
  notes,
});

function mondayEasy(dayOffset: number, weekNumber: number, km: number): SeedSession {
  const distanceMeters = km * 1000;
  return {
    dayOffset,
    weekNumber,
    title: "Easy run",
    sessionType: "run",
    runSubtype: "easy",
    plannedDistanceMeters: distanceMeters,
    targetPaceMinSecondsPerKm: PACE.easyMin,
    targetPaceMaxSecondsPerKm: PACE.easyMax,
    outdoorInstructions: `${km} km relaxed and conversational. Flat, familiar route.`,
    treadmillInstructions: `${km} km at 1% incline, easy effort — adjust speed to hold 6:25–6:45/km.`,
    steps: [
      {
        stepType: "work",
        distanceMeters,
        targetPaceMinSecondsPerKm: PACE.easyMin,
        targetPaceMaxSecondsPerKm: PACE.easyMax,
        notes: "Relaxed, conversational effort",
      },
    ],
  };
}

function thursdayOptionalRecovery(dayOffset: number, weekNumber: number, km: number | null): SeedSession {
  const distanceMeters = km ? km * 1000 : undefined;
  return {
    dayOffset,
    weekNumber,
    title: "Optional recovery run",
    sessionType: "run",
    runSubtype: "recovery",
    isOptional: true,
    plannedDistanceMeters: distanceMeters,
    targetPaceMinSecondsPerKm: PACE.recoveryMin,
    targetPaceMaxSecondsPerKm: PACE.recoveryMax,
    outdoorInstructions: km
      ? `${km} km very easy shakeout, or rest — this is the first session to cut if recovery is poor.`
      : "Full rest, or a short 15–20 min walk. First session to cut if recovery is poor.",
    treadmillInstructions: km ? `${km} km at 1% incline, very easy effort.` : undefined,
    notes: "Optional — skip for extra rest if legs are heavy or sleep/recovery has been poor this week.",
    steps: distanceMeters
      ? [
          {
            stepType: "work",
            distanceMeters,
            targetPaceMinSecondsPerKm: PACE.recoveryMin,
            targetPaceMaxSecondsPerKm: PACE.recoveryMax,
            notes: "Very easy, no watch-checking",
          },
        ]
      : undefined,
  };
}

function fridayStrength(dayOffset: number, weekNumber: number): SeedSession {
  return {
    dayOffset,
    weekNumber,
    title: "Strength — runner-focused",
    sessionType: "strength",
    plannedDurationSeconds: 40 * 60,
    outdoorInstructions:
      "40 min: squats, single-leg RDLs, step-ups, calf raises, planks and side planks. Moderate load, controlled tempo.",
    notes: "Focus on lower-body strength and single-leg stability for running economy and injury resistance.",
  };
}

function fridayTaperMobility(dayOffset: number, weekNumber: number): SeedSession {
  return {
    dayOffset,
    weekNumber,
    title: "Light mobility (race taper)",
    sessionType: "mobility",
    plannedDurationSeconds: 20 * 60,
    outdoorInstructions: "20 min: gentle mobility, hips and calves, easy core activation. No heavy loading this week.",
    notes: "Taper adjustment — swapped from the usual strength session to stay fresh for race day.",
  };
}

function cycleClass(dayOffset: number, weekNumber: number, minutes = 45): SeedSession {
  return {
    dayOffset,
    weekNumber,
    title: "Cycle class",
    sessionType: "cycle",
    plannedDurationSeconds: minutes * 60,
    outdoorInstructions: `${minutes} min indoor cycle class, moderate steady effort.`,
    notes: "Low-impact aerobic work to support running volume without extra pounding.",
  };
}

function raceWeekSaturdayRest(dayOffset: number, weekNumber: number): SeedSession {
  return {
    dayOffset,
    weekNumber,
    title: "Rest day (pre-race)",
    sessionType: "rest",
    notes: "Full rest the day before the race. Hydrate, eat normally, lay out race kit.",
  };
}

function qualityWorkout(params: {
  dayOffset: number;
  weekNumber: number;
  title: string;
  steps: SeedStep[];
  plannedDistanceMeters?: number;
  plannedDurationSeconds?: number;
  outdoorInstructions: string;
  treadmillInstructions: string;
  notes?: string;
}): SeedSession {
  return {
    dayOffset: params.dayOffset,
    weekNumber: params.weekNumber,
    title: params.title,
    sessionType: "run",
    runSubtype: "intervals",
    plannedDistanceMeters: params.plannedDistanceMeters,
    plannedDurationSeconds: params.plannedDurationSeconds,
    outdoorInstructions: params.outdoorInstructions,
    treadmillInstructions: params.treadmillInstructions,
    notes: params.notes,
    steps: params.steps,
  };
}

function longRun(params: {
  dayOffset: number;
  weekNumber: number;
  title: string;
  km: number;
  isRace?: boolean;
  notes?: string;
  extraSteps?: SeedStep[];
}): SeedSession {
  const distanceMeters = params.km * 1000;
  if (params.isRace) {
    return {
      dayOffset: params.dayOffset,
      weekNumber: params.weekNumber,
      title: "Nike Melbourne Half Marathon",
      sessionType: "run",
      runSubtype: "race",
      plannedDistanceMeters: distanceMeters,
      targetPaceMinSecondsPerKm: PACE.goalMin,
      targetPaceMaxSecondsPerKm: PACE.goalMax,
      outdoorInstructions: "Race day. Goal: sub-2:00:00 at an even 5:38–5:42/km. Trust the taper.",
      notes: params.notes,
      steps: [
        {
          stepType: "work",
          distanceMeters,
          targetPaceMinSecondsPerKm: PACE.goalMin,
          targetPaceMaxSecondsPerKm: PACE.goalMax,
          notes: "Even pacing — resist starting fast in the field",
        },
      ],
    };
  }
  return {
    dayOffset: params.dayOffset,
    weekNumber: params.weekNumber,
    title: params.title,
    sessionType: "run",
    runSubtype: "long",
    plannedDistanceMeters: distanceMeters,
    targetPaceMinSecondsPerKm: PACE.longMin,
    targetPaceMaxSecondsPerKm: PACE.longMax,
    outdoorInstructions: `${params.km} km long run, steady and controlled at 6:15–6:40/km.`,
    treadmillInstructions: `${params.km} km at 1% incline, steady effort, 6:15–6:40/km.`,
    notes: params.notes,
    steps: [
      { stepType: "warmup", durationSeconds: 300, notes: "Easy start, settle into rhythm" },
      ...(params.extraSteps ?? [
        {
          stepType: "work",
          distanceMeters,
          targetPaceMinSecondsPerKm: PACE.longMin,
          targetPaceMaxSecondsPerKm: PACE.longMax,
        },
      ]),
      { stepType: "cooldown", durationSeconds: 300, notes: "Walk it out" },
    ],
  };
}

// --- Weekly quality sessions (Wednesdays), exact numbers from the brief ---

const week1Quality = qualityWorkout({
  dayOffset: 2,
  weekNumber: 1,
  title: "3 × 5 min @ goal-adjacent pace",
  plannedDurationSeconds: 10 * 60 + 3 * 300 + 2 * 120 + 10 * 60,
  outdoorInstructions: "Warm up, then 3 × 5 min at 5:45–5:50/km with 2 min easy jog recovery. Cool down.",
  treadmillInstructions: "Same structure on the treadmill at 1% incline — 3 × 5 min @ 5:45–5:50/km, 2 min easy between.",
  steps: [
    WARMUP(),
    { stepType: "repeat", repeatCount: 3, notes: "Repeat work + recovery 3 times" },
    { stepType: "work", durationSeconds: 300, targetPaceMinSecondsPerKm: 345, targetPaceMaxSecondsPerKm: 350, notes: "Controlled, comfortably hard" },
    { stepType: "recovery", durationSeconds: 120, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy jog" },
    COOLDOWN(),
  ],
});

const week2Quality = qualityWorkout({
  dayOffset: 9,
  weekNumber: 2,
  title: "4 × 800 m @ pace",
  outdoorInstructions: "Warm up, then 4 × 800 m at 5:15–5:25/km with 400 m easy jog recovery. Cool down.",
  treadmillInstructions: "Same structure on the treadmill — 4 × 800 m @ 5:15–5:25/km, 400 m easy jog between.",
  steps: [
    WARMUP(),
    { stepType: "repeat", repeatCount: 4, notes: "Repeat work + recovery 4 times" },
    { stepType: "work", distanceMeters: 800, targetPaceMinSecondsPerKm: 315, targetPaceMaxSecondsPerKm: 325, notes: "Sharp but controlled" },
    { stepType: "recovery", distanceMeters: 400, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy jog" },
    COOLDOWN(),
  ],
});

const week3Quality = qualityWorkout({
  dayOffset: 16,
  weekNumber: 3,
  title: "4 km continuous @ pace",
  plannedDistanceMeters: 4000,
  outdoorInstructions: "Warm up, then 4 km continuous at 5:45–5:50/km. Cool down.",
  treadmillInstructions: "Warm up, then 4 km continuous at 5:45–5:50/km, 1% incline. Cool down.",
  steps: [
    WARMUP(),
    { stepType: "work", distanceMeters: 4000, targetPaceMinSecondsPerKm: 345, targetPaceMaxSecondsPerKm: 350, notes: "Steady, evenly paced" },
    COOLDOWN(),
  ],
});

const week4Quality = qualityWorkout({
  dayOffset: 23,
  weekNumber: 4,
  title: "6 × 2 min @ pace",
  outdoorInstructions: "Warm up, then 6 × 2 min at 5:15–5:25/km with 90 sec easy jog recovery. Cool down.",
  treadmillInstructions: "Same structure on the treadmill — 6 × 2 min @ 5:15–5:25/km, 90 sec easy jog between.",
  steps: [
    WARMUP(),
    { stepType: "repeat", repeatCount: 6, notes: "Repeat work + recovery 6 times" },
    { stepType: "work", durationSeconds: 120, targetPaceMinSecondsPerKm: 315, targetPaceMaxSecondsPerKm: 325, notes: "Sharp, controlled" },
    { stepType: "recovery", durationSeconds: 90, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy jog" },
    COOLDOWN(),
  ],
});

const week5Quality = qualityWorkout({
  dayOffset: 30,
  weekNumber: 5,
  title: "5 km @ goal pace",
  plannedDistanceMeters: 5000,
  outdoorInstructions: "Warm up, then 5 km continuous at 5:40–5:42/km — goal-pace practice. Cool down.",
  treadmillInstructions: "Warm up, then 5 km at 5:40–5:42/km, 1% incline. Cool down.",
  steps: [
    WARMUP(),
    { stepType: "work", distanceMeters: 5000, targetPaceMinSecondsPerKm: 340, targetPaceMaxSecondsPerKm: 342, notes: "Even, goal half-marathon effort" },
    COOLDOWN(),
  ],
});

const week6Quality = qualityWorkout({
  dayOffset: 37,
  weekNumber: 6,
  title: "3 × 2 km @ pace",
  outdoorInstructions: "Warm up, then 3 × 2 km at 5:30–5:35/km with 3 min recovery jog. Cool down.",
  treadmillInstructions: "Same structure on the treadmill — 3 × 2 km @ 5:30–5:35/km, 3 min easy jog between.",
  steps: [
    WARMUP(),
    { stepType: "repeat", repeatCount: 3, notes: "Repeat work + recovery 3 times" },
    { stepType: "work", distanceMeters: 2000, targetPaceMinSecondsPerKm: 330, targetPaceMaxSecondsPerKm: 335, notes: "Strong, controlled" },
    { stepType: "recovery", durationSeconds: 180, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy jog" },
    COOLDOWN(),
  ],
});

const week7Quality = qualityWorkout({
  dayOffset: 44,
  weekNumber: 7,
  title: "6 km @ goal pace",
  plannedDistanceMeters: 6000,
  outdoorInstructions: "Warm up, then 6 km continuous at 5:38–5:42/km — race-pace rehearsal. Cool down.",
  treadmillInstructions: "Warm up, then 6 km at 5:38–5:42/km, 1% incline. Cool down.",
  steps: [
    WARMUP(),
    { stepType: "work", distanceMeters: 6000, targetPaceMinSecondsPerKm: PACE.goalMin, targetPaceMaxSecondsPerKm: PACE.goalMax, notes: "Even, race-effort pacing" },
    COOLDOWN(),
  ],
});

const raceWeekQuality = qualityWorkout({
  dayOffset: 51,
  weekNumber: 8,
  title: "2 km @ goal pace (shakeout)",
  plannedDistanceMeters: 2000,
  outdoorInstructions: "Short warm up, then 2 km at 5:38–5:42/km to prime the legs. Easy cool down.",
  treadmillInstructions: "Short warm up, then 2 km at 5:38–5:42/km, 1% incline. Easy cool down.",
  notes: "Taper primer — keep it light, this is about rhythm, not fitness.",
  steps: [
    { stepType: "warmup", durationSeconds: 480, targetPaceMinSecondsPerKm: PACE.easyMin, targetPaceMaxSecondsPerKm: PACE.easyMax },
    { stepType: "work", distanceMeters: 2000, targetPaceMinSecondsPerKm: PACE.goalMin, targetPaceMaxSecondsPerKm: PACE.goalMax, notes: "Relaxed race-pace rhythm" },
    { stepType: "cooldown", durationSeconds: 480, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax },
  ],
});

// --- Full 8-week program ---

export const MELBOURNE_HALF_TEMPLATE_SESSIONS: SeedSession[] = [
  // Week 1 (Mon 17 Aug – Sun 23 Aug)
  mondayEasy(0, 1, 5),
  cycleClass(1, 1),
  week1Quality,
  thursdayOptionalRecovery(3, 1, 4),
  fridayStrength(4, 1),
  cycleClass(5, 1),
  longRun({ dayOffset: 6, weekNumber: 1, title: "Long run", km: 8 }),

  // Week 2 (Mon 24 Aug – Sun 30 Aug)
  mondayEasy(7, 2, 5),
  cycleClass(8, 2),
  week2Quality,
  thursdayOptionalRecovery(10, 2, 4),
  fridayStrength(11, 2),
  cycleClass(12, 2),
  longRun({ dayOffset: 13, weekNumber: 2, title: "Long run", km: 10 }),

  // Week 3 (Mon 31 Aug – Sun 6 Sep)
  mondayEasy(14, 3, 6),
  cycleClass(15, 3),
  week3Quality,
  thursdayOptionalRecovery(17, 3, 4),
  fridayStrength(18, 3),
  cycleClass(19, 3),
  longRun({ dayOffset: 20, weekNumber: 3, title: "Long run", km: 13 }),

  // Week 4 — recovery (Mon 7 Sep – Sun 13 Sep)
  mondayEasy(21, 4, 5),
  cycleClass(22, 4),
  week4Quality,
  thursdayOptionalRecovery(24, 4, 4),
  fridayStrength(25, 4),
  cycleClass(26, 4),
  longRun({ dayOffset: 27, weekNumber: 4, title: "Long run (recovery week)", km: 10 }),

  // Week 5 (Mon 14 Sep – Sun 20 Sep)
  mondayEasy(28, 5, 6),
  cycleClass(29, 5),
  week5Quality,
  thursdayOptionalRecovery(31, 5, 4),
  fridayStrength(32, 5),
  cycleClass(33, 5),
  longRun({ dayOffset: 34, weekNumber: 5, title: "Long run", km: 15 }),

  // Week 6 (Mon 21 Sep – Sun 27 Sep)
  mondayEasy(35, 6, 6),
  cycleClass(36, 6),
  week6Quality,
  thursdayOptionalRecovery(38, 6, 4),
  fridayStrength(39, 6),
  cycleClass(40, 6),
  longRun({
    dayOffset: 41,
    weekNumber: 6,
    title: "Long run + race nutrition rehearsal",
    km: 17,
    notes: "Race nutrition rehearsal: practice exact race-day gels/fluids and timing on this run.",
  }),

  // Week 7 (Mon 28 Sep – Sun 4 Oct)
  mondayEasy(42, 7, 6),
  cycleClass(43, 7),
  week7Quality,
  thursdayOptionalRecovery(45, 7, 4),
  fridayStrength(46, 7),
  cycleClass(47, 7),
  longRun({
    dayOffset: 48,
    weekNumber: 7,
    title: "Long run, progressive finish",
    km: 18,
    notes: "Final 5 km progressing toward 5:50–6:00/km if it feels controlled — do not force it.",
    extraSteps: [
      { stepType: "work", distanceMeters: 13000, targetPaceMinSecondsPerKm: PACE.longMin, targetPaceMaxSecondsPerKm: PACE.longMax, notes: "Steady long-run effort" },
      { stepType: "work", distanceMeters: 5000, targetPaceMinSecondsPerKm: 350, targetPaceMaxSecondsPerKm: 360, notes: "Progress toward 5:50–6:00/km only if controlled" },
    ],
  }),

  // Race week (Mon 5 Oct – Sun 11 Oct)
  mondayEasy(49, 8, 4),
  cycleClass(50, 8, 30),
  raceWeekQuality,
  thursdayOptionalRecovery(52, 8, null),
  fridayTaperMobility(53, 8),
  raceWeekSaturdayRest(54, 8),
  longRun({ dayOffset: 55, weekNumber: 8, title: "Race day", km: 21.1, isRace: true, notes: "Goal: sub-2:00:00, even 5:38–5:42/km pacing." }),
];
