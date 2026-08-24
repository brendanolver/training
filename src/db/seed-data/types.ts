export type SeedSessionType =
  | "run"
  | "cycle"
  | "strength"
  | "swim"
  | "walk"
  | "mobility"
  | "rest"
  | "other";

export type SeedRunSubtype =
  | "easy"
  | "recovery"
  | "long"
  | "steady"
  | "tempo"
  | "intervals"
  | "goal_pace"
  | "race"
  | "other";

export type SeedStepType = "warmup" | "work" | "recovery" | "cooldown" | "repeat";

export interface SeedStep {
  stepType: SeedStepType;
  distanceMeters?: number;
  durationSeconds?: number;
  targetPaceMinSecondsPerKm?: number;
  targetPaceMaxSecondsPerKm?: number;
  targetEffort?: string;
  repeatCount?: number;
  notes?: string;
}

export interface SeedSession {
  dayOffset: number;
  weekNumber: number;
  title: string;
  sessionType: SeedSessionType;
  runSubtype?: SeedRunSubtype;
  isOptional?: boolean;
  plannedDistanceMeters?: number;
  plannedDurationSeconds?: number;
  targetPaceMinSecondsPerKm?: number;
  targetPaceMaxSecondsPerKm?: number;
  outdoorInstructions?: string;
  treadmillInstructions?: string;
  notes?: string;
  steps?: SeedStep[];
}
