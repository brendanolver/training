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

// --- Revised 18 Sep – 10 Oct return-to-training schedule (dayOffset 32–54) ---
// Superseded after a mid-September cold/flu (skipped 12–16 Sep, resumed 17 Sep).
// Cadence from here to race week: Mon cycle, Tue run, Wed cycle, Thu run,
// Fri weights, Sat optional cycle/rest, Sun long run. Race day (dayOffset 55,
// 11 Oct) is unchanged — see the `longRun({ isRace: true, ... })` entry below.

const returnToRunningLongRun = {
  dayOffset: 34,
  weekNumber: 5,
  title: "Return-to-running long run",
  sessionType: "run",
  runSubtype: "long",
  plannedDistanceMeters: 11000,
  targetPaceMinSecondsPerKm: PACE.longMin, // 6:15
  targetPaceMaxSecondsPerKm: PACE.longMax, // 6:40
  outdoorInstructions:
    "11 km, genuinely easy — acceptable range 10–12 km, do not exceed 12 km. Steady at 6:15–6:40/km.",
  treadmillInstructions: "11 km at 1% incline, genuinely easy, 6:15–6:40/km. Do not exceed 12 km.",
  notes:
    "Target RPE 4–5. Stop for unusual fatigue, dizziness, chest discomfort, abnormal breathlessness or returning illness symptoms.",
  steps: [
    { stepType: "warmup", durationSeconds: 300, notes: "Easy start, settle into rhythm" },
    {
      stepType: "work",
      distanceMeters: 11000,
      targetPaceMinSecondsPerKm: PACE.longMin,
      targetPaceMaxSecondsPerKm: PACE.longMax,
      notes: "Genuinely easy — acceptable range 10–12 km",
    },
    { stepType: "cooldown", durationSeconds: 300, notes: "Walk it out" },
  ],
} satisfies SeedSession;

const controlledIntervals = {
  dayOffset: 36,
  weekNumber: 6,
  title: "3 × 1.5 km controlled goal-pace intervals",
  sessionType: "run",
  runSubtype: "intervals",
  outdoorInstructions:
    "Warm up 1.5 km easy, then 3 × 1.5 km at 5:35–5:40/km with 3 min easy jog recovery. Cool down 1–1.5 km easy. Complete only if fully recovered — convert to an easy 5–6 km run if energy is unusually low.",
  treadmillInstructions:
    "Same structure on the treadmill — 1.5 km warm up, 3 × 1.5 km @ 5:35–5:40/km, 3 min easy jog recovery, 1–1.5 km cool down.",
  notes:
    "Target RPE 6–7. Finish feeling capable of another repetition — controlled, not maximal. Convert to an easy 5–6 km run if energy is unusually low.",
  steps: [
    { stepType: "warmup", distanceMeters: 1500, targetPaceMinSecondsPerKm: 385, targetPaceMaxSecondsPerKm: 410, notes: "Easy, settle in" },
    { stepType: "repeat", repeatCount: 3, notes: "Repeat work + recovery 3 times" },
    { stepType: "work", distanceMeters: 1500, targetPaceMinSecondsPerKm: 335, targetPaceMaxSecondsPerKm: 340, notes: "Controlled goal-pace effort" },
    { stepType: "recovery", durationSeconds: 180, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy jogging" },
    { stepType: "cooldown", distanceMeters: 1250, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy, 1–1.5 km" },
  ],
} satisfies SeedSession;

const finalLongRunWithNutrition = {
  dayOffset: 41,
  weekNumber: 6,
  title: "Final major long run and race-nutrition rehearsal",
  sessionType: "run",
  runSubtype: "long",
  plannedDistanceMeters: 16000,
  targetPaceMinSecondsPerKm: 370, // 6:10
  targetPaceMaxSecondsPerKm: 395, // 6:35
  outdoorInstructions:
    "16 km at 6:10–6:35/km. Optional extension to 17 km only if fully recovered and feeling controlled. Practise race breakfast, hydration and intended race nutrition. Do not turn this into a time trial.",
  treadmillInstructions: "16 km at 1% incline, 6:10–6:35/km. Optional extension to 17 km only if fully recovered.",
  notes: "Target RPE 4–6. Race-nutrition rehearsal — practise exact race-day fuelling.",
  steps: [
    { stepType: "warmup", durationSeconds: 300, notes: "Easy start" },
    {
      stepType: "work",
      distanceMeters: 16000,
      targetPaceMinSecondsPerKm: 370,
      targetPaceMaxSecondsPerKm: 395,
      notes: "Controlled — optional extension to 17 km only if fully recovered",
    },
    { stepType: "cooldown", durationSeconds: 300, notes: "Walk it out" },
  ],
} satisfies SeedSession;

const goalPaceSixKm = {
  dayOffset: 43,
  weekNumber: 7,
  title: "6 km at half-marathon goal pace",
  sessionType: "run",
  runSubtype: "goal_pace",
  plannedDistanceMeters: 6000,
  outdoorInstructions:
    "Warm up 1.5–2 km easy, then 6 km at 5:38–5:42/km. Cool down 1–1.5 km easy. Controlled race-pace rehearsal, not an all-out test.",
  treadmillInstructions: "Same structure on the treadmill — 1.5–2 km warm up, 6 km @ 5:38–5:42/km, 1–1.5 km cool down.",
  notes: "Target RPE 6–7. Controlled race-pace rehearsal, not an all-out test.",
  steps: [
    { stepType: "warmup", distanceMeters: 1750, targetPaceMinSecondsPerKm: 385, targetPaceMaxSecondsPerKm: 410, notes: "Easy, 1.5–2 km" },
    { stepType: "work", distanceMeters: 6000, targetPaceMinSecondsPerKm: PACE.goalMin, targetPaceMaxSecondsPerKm: PACE.goalMax, notes: "Even, race-effort pacing" },
    { stepType: "cooldown", distanceMeters: 1250, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy, 1–1.5 km" },
  ],
} satisfies SeedSession;

const taperLongRun = {
  dayOffset: 48,
  weekNumber: 7,
  title: "Taper long run",
  sessionType: "run",
  runSubtype: "long",
  plannedDistanceMeters: 11000,
  targetPaceMinSecondsPerKm: 370,
  targetPaceMaxSecondsPerKm: 395,
  outdoorInstructions:
    "11 km, comfortable and controlled throughout — acceptable range 10–12 km, at 6:10–6:35/km. Do not add a progressive finish.",
  treadmillInstructions: "11 km at 1% incline, comfortable and controlled, 6:10–6:35/km. No progressive finish.",
  notes: "Target RPE 4–5. Taper week — no progressive finish, no time trial. Deliberately not the 18 km originally planned here.",
  steps: [
    { stepType: "warmup", durationSeconds: 300, notes: "Easy start" },
    {
      stepType: "work",
      distanceMeters: 11000,
      targetPaceMinSecondsPerKm: 370,
      targetPaceMaxSecondsPerKm: 395,
      notes: "Comfortable and controlled — acceptable range 10–12 km",
    },
    { stepType: "cooldown", durationSeconds: 300, notes: "Walk it out" },
  ],
} satisfies SeedSession;

const raceWeekShakeout = {
  dayOffset: 50,
  weekNumber: 8,
  title: "Race-week goal-pace shakeout",
  sessionType: "run",
  runSubtype: "goal_pace",
  plannedDistanceMeters: 4500, // ~4–5 km total (warm-up + work + cool-down)
  outdoorInstructions:
    "Warm up 1.5 km easy, then 2 km at 5:38–5:42/km. Cool down 1–1.5 km easy — total approximately 4–5 km. Finish feeling fresh and controlled.",
  treadmillInstructions: "Same structure on the treadmill — 1.5 km warm up, 2 km @ 5:38–5:42/km, 1–1.5 km cool down.",
  notes: "Target RPE 5–6. Finish feeling fresh and controlled.",
  steps: [
    { stepType: "warmup", distanceMeters: 1500, targetPaceMinSecondsPerKm: 385, targetPaceMaxSecondsPerKm: 410, notes: "Easy" },
    { stepType: "work", distanceMeters: 2000, targetPaceMinSecondsPerKm: PACE.goalMin, targetPaceMaxSecondsPerKm: PACE.goalMax, notes: "Relaxed race-pace rhythm" },
    { stepType: "cooldown", distanceMeters: 1250, targetPaceMinSecondsPerKm: PACE.recoveryMin, targetPaceMaxSecondsPerKm: PACE.recoveryMax, notes: "Easy, 1–1.5 km" },
  ],
} satisfies SeedSession;

const optionalPreRaceJog = {
  dayOffset: 52,
  weekNumber: 8,
  title: "Optional pre-race recovery jog",
  sessionType: "run",
  runSubtype: "recovery",
  isOptional: true,
  plannedDistanceMeters: 3000,
  targetPaceMinSecondsPerKm: 395, // 6:35
  targetPaceMaxSecondsPerKm: 420, // 7:00
  outdoorInstructions:
    "3 km at 6:35–7:00/km, or complete rest — both are equally acceptable. Do not run faster than the target range.",
  treadmillInstructions: "3 km at 1% incline, 6:35–7:00/km, or complete rest.",
  notes: "Target RPE 2–3.",
  steps: [
    { stepType: "work", distanceMeters: 3000, targetPaceMinSecondsPerKm: 395, targetPaceMaxSecondsPerKm: 420, notes: "Easy — or rest instead" },
  ],
} satisfies SeedSession;

function returnCycle(params: {
  dayOffset: number;
  weekNumber: number;
  title: string;
  minutes: number;
  rangeText: string;
  rpeText: string;
  instructions: string;
  isOptional?: boolean;
}): SeedSession {
  return {
    dayOffset: params.dayOffset,
    weekNumber: params.weekNumber,
    title: params.title,
    sessionType: "cycle",
    isOptional: params.isOptional ?? false,
    plannedDurationSeconds: params.minutes * 60,
    outdoorInstructions: `${params.rangeText}. ${params.instructions}`,
    notes: `Target RPE ${params.rpeText}.`,
  };
}

function returnStrength(params: {
  dayOffset: number;
  weekNumber: number;
  title: string;
  minutes: number;
  rangeText: string;
  rpeText: string;
  instructions: string;
}): SeedSession {
  return {
    dayOffset: params.dayOffset,
    weekNumber: params.weekNumber,
    title: params.title,
    sessionType: "strength",
    plannedDurationSeconds: params.minutes * 60,
    outdoorInstructions: `${params.rangeText}. ${params.instructions}`,
    notes: `Target RPE ${params.rpeText}.`,
  };
}

function returnEasyRun(params: {
  dayOffset: number;
  weekNumber: number;
  km: number;
  rangeText: string;
}): SeedSession {
  const distanceMeters = params.km * 1000;
  return {
    dayOffset: params.dayOffset,
    weekNumber: params.weekNumber,
    title: "Easy recovery run",
    sessionType: "run",
    runSubtype: "recovery",
    isOptional: true,
    plannedDistanceMeters: distanceMeters,
    targetPaceMinSecondsPerKm: 380, // 6:20
    targetPaceMaxSecondsPerKm: 410, // 6:50
    outdoorInstructions: `${params.km} km, genuinely easy — acceptable range ${params.rangeText}, at 6:20–6:50/km. Rest instead if fatigue is present.`,
    treadmillInstructions: `${params.km} km at 1% incline, genuinely easy, 6:20–6:50/km.`,
    notes: "Target RPE 3–4. This must remain genuinely easy.",
    steps: [
      {
        stepType: "work",
        distanceMeters,
        targetPaceMinSecondsPerKm: 380,
        targetPaceMaxSecondsPerKm: 410,
        notes: `Genuinely easy — acceptable range ${params.rangeText}`,
      },
    ],
  };
}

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
  returnStrength({
    dayOffset: 32,
    weekNumber: 5,
    title: "Light return-to-training strength",
    minutes: 30,
    rangeText: "25–35 min",
    rpeText: "4–5",
    instructions:
      "Keep leg work light. Do not train to failure. Skip the session if unusual fatigue or illness symptoms return.",
  }),
  returnCycle({
    dayOffset: 33,
    weekNumber: 5,
    title: "Optional easy cycle or rest",
    minutes: 25,
    rangeText: "20–30 min",
    rpeText: "3–4",
    isOptional: true,
    instructions: "Remain at conversational effort, or full rest. Skip if tired or if any illness symptoms return.",
  }),
  returnToRunningLongRun,

  // Week 6 (Mon 21 Sep – Sun 27 Sep) — revised return-to-training cadence:
  // Mon cycle, Tue run, Wed cycle, Thu run, Fri weights, Sat optional cycle/rest, Sun long run.
  returnCycle({
    dayOffset: 35,
    weekNumber: 6,
    title: "Controlled cycle class",
    minutes: 42,
    rangeText: "40–45 min",
    rpeText: "4–5",
    instructions: "Aerobic and controlled. Avoid high-intensity efforts following Sunday's long run.",
  }),
  controlledIntervals,
  returnCycle({
    dayOffset: 37,
    weekNumber: 6,
    title: "Easy aerobic cycle",
    minutes: 42,
    rangeText: "40–45 min",
    rpeText: "4–5",
    instructions: "Keep this controlled following Tuesday's quality run.",
  }),
  returnEasyRun({ dayOffset: 38, weekNumber: 6, km: 5, rangeText: "4–6 km" }),
  returnStrength({
    dayOffset: 39,
    weekNumber: 6,
    title: "Light runner-focused strength",
    minutes: 35,
    rangeText: "30–40 min",
    rpeText: "5",
    instructions: "No training to failure and no unusually heavy leg exercises.",
  }),
  returnCycle({
    dayOffset: 40,
    weekNumber: 6,
    title: "Optional easy cycle or rest",
    minutes: 35,
    rangeText: "30–40 min",
    rpeText: "3–4",
    isOptional: true,
    instructions: "Skip if the legs feel tired before Sunday's long run.",
  }),
  finalLongRunWithNutrition,

  // Week 7 (Mon 28 Sep – Sun 4 Oct)
  returnCycle({
    dayOffset: 42,
    weekNumber: 7,
    title: "Long-run recovery cycle",
    minutes: 35,
    rangeText: "30–40 min",
    rpeText: "3–4",
    isOptional: true,
    instructions: "Easy spinning only. Skip if Sunday's long run has caused unusual fatigue.",
  }),
  goalPaceSixKm,
  returnCycle({
    dayOffset: 44,
    weekNumber: 7,
    title: "Easy aerobic cycle",
    minutes: 40,
    rangeText: "35–45 min",
    rpeText: "3–4",
    instructions: "Easy recovery-focused cycling.",
  }),
  returnEasyRun({ dayOffset: 45, weekNumber: 7, km: 5, rangeText: "4–6 km" }),
  returnStrength({
    dayOffset: 46,
    weekNumber: 7,
    title: "Light maintenance strength",
    minutes: 27,
    rangeText: "25–30 min",
    rpeText: "4–5",
    instructions: "Avoid heavy legs, training to failure, or anything likely to create soreness.",
  }),
  returnCycle({
    dayOffset: 47,
    weekNumber: 7,
    title: "Optional easy taper cycle or rest",
    minutes: 25,
    rangeText: "20–30 min",
    rpeText: "3",
    isOptional: true,
    instructions: "Easy conversational effort, or full rest.",
  }),
  taperLongRun,

  // Race week (Mon 5 Oct – Sun 11 Oct)
  returnCycle({
    dayOffset: 49,
    weekNumber: 8,
    title: "Easy taper cycle",
    minutes: 27,
    rangeText: "25–30 min",
    rpeText: "3",
    isOptional: true,
    instructions: "Easy spinning only.",
  }),
  raceWeekShakeout,
  returnCycle({
    dayOffset: 51,
    weekNumber: 8,
    title: "Optional easy cycle",
    minutes: 22,
    rangeText: "20–25 min",
    rpeText: "2–3",
    isOptional: true,
    instructions: "Very easy. Skip if there is any fatigue.",
  }),
  optionalPreRaceJog,
  {
    dayOffset: 53,
    weekNumber: 8,
    title: "Light pre-race mobility",
    sessionType: "mobility",
    plannedDurationSeconds: 18 * 60, // 15–20 min
    outdoorInstructions: "15–20 min. No strength training or exercises likely to create muscle soreness.",
    notes: "Target RPE 2. Race-week taper adjustment — mobility instead of weights.",
  } satisfies SeedSession,
  {
    dayOffset: 54,
    weekNumber: 8,
    title: "Complete pre-race rest",
    sessionType: "rest",
    notes: "Prepare clothing, shoes, nutrition and transport. No formal exercise.",
  } satisfies SeedSession,
  longRun({ dayOffset: 55, weekNumber: 8, title: "Race day", km: 21.1, isRace: true, notes: "Goal: sub-2:00:00, even 5:38–5:42/km pacing." }),
];
