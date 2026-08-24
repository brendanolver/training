import { z } from "zod";
import { optionalEnum } from "./common";

export const sessionTypeValues = [
  "run",
  "cycle",
  "strength",
  "swim",
  "walk",
  "mobility",
  "rest",
  "other",
] as const;

export const runSubtypeValues = [
  "easy",
  "recovery",
  "long",
  "steady",
  "tempo",
  "intervals",
  "goal_pace",
  "race",
  "other",
] as const;

export const locationValues = ["outdoor", "treadmill", "indoor", "class", "other"] as const;

const numericString = (opts?: { min?: number; max?: number }) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (v === "" || v == null ? undefined : Number(v)))
    .refine((v) => v === undefined || !Number.isNaN(v), "Must be a number")
    .refine((v) => v === undefined || opts?.min == null || v >= opts.min, `Must be at least ${opts?.min}`)
    .refine((v) => v === undefined || opts?.max == null || v <= opts.max, `Must be at most ${opts?.max}`)
    .optional();

export const workoutLogSchema = z.object({
  plannedSessionId: z.string().uuid().optional().nullable(),
  workoutType: z.enum(sessionTypeValues),
  runSubtype: optionalEnum(runSubtypeValues),
  performedAtDate: z.string().min(1, "Date is required"),
  performedAtTime: z.string().min(1, "Time is required"),
  location: optionalEnum(locationValues),
  distanceKm: numericString({ min: 0, max: 500 }),
  durationText: z.string().optional(),
  avgHeartRateBpm: numericString({ min: 30, max: 250 }),
  maxHeartRateBpm: numericString({ min: 30, max: 250 }),
  rpe: numericString({ min: 1, max: 10 }),
  treadmillInclinePercent: numericString({ min: 0, max: 15 }),
  elevationGainMeters: numericString({ min: 0, max: 10000 }),
  notes: z.string().max(2000).optional(),
  hasPain: z.coerce.boolean().optional(),
  painNotes: z.string().max(1000).optional(),
});

export type WorkoutLogInput = z.infer<typeof workoutLogSchema>;

export const rescheduleSchema = z.object({
  plannedSessionId: z.string().uuid(),
  newDate: z.string().min(1),
});

export const skipSchema = z.object({
  plannedSessionId: z.string().uuid(),
  reason: z.string().max(500).optional(),
});
