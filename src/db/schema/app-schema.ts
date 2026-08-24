import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  date,
  numeric,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import { user } from "./auth-schema";

// ---------- Enums ----------

export const programTypeEnum = pgEnum("program_type", [
  "running",
  "cycling",
  "triathlon",
  "strength",
  "general_fitness",
  "custom",
]);

export const programStatusEnum = pgEnum("program_status", [
  "upcoming",
  "active",
  "completed",
  "archived",
]);

export const programProgressStatusEnum = pgEnum("program_progress_status", [
  "on_track",
  "possible",
  "needs_reassessment",
  "completed",
]);

export const sessionTypeEnum = pgEnum("session_type", [
  "run",
  "cycle",
  "strength",
  "swim",
  "walk",
  "mobility",
  "rest",
  "other",
]);

export const runSubtypeEnum = pgEnum("run_subtype", [
  "easy",
  "recovery",
  "long",
  "steady",
  "tempo",
  "intervals",
  "goal_pace",
  "race",
  "other",
]);

export const sessionStatusEnum = pgEnum("session_status", [
  "planned",
  "completed",
  "skipped",
  "rescheduled",
]);

export const stepTypeEnum = pgEnum("step_type", [
  "warmup",
  "work",
  "recovery",
  "cooldown",
  "repeat",
]);

export const locationTypeEnum = pgEnum("location_type", [
  "outdoor",
  "treadmill",
  "indoor",
  "class",
  "other",
]);

export const distanceUnitEnum = pgEnum("distance_unit", ["km", "mi"]);

export const paceFormatEnum = pgEnum("pace_format", ["min_per_km", "min_per_mi"]);

export const adjustmentTypeEnum = pgEnum("adjustment_type", [
  "reschedule",
  "skip",
  "edit",
  "unplanned_added",
  "restore",
]);

export const integrationProviderEnum = pgEnum("integration_provider", ["strava"]);

export const integrationStatusEnum = pgEnum("integration_status", [
  "not_connected",
  "connected",
  "error",
]);

// ---------- Preferences ----------

export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  timezone: text("timezone").notNull().default("Australia/Melbourne"),
  distanceUnit: distanceUnitEnum("distance_unit").notNull().default("km"),
  paceFormat: paceFormatEnum("pace_format").notNull().default("min_per_km"),
  defaultTreadmillInclinePercent: numeric("default_treadmill_incline_percent", {
    precision: 4,
    scale: 1,
  })
    .notNull()
    .default("1.0"),
  preferredTrainingDays: integer("preferred_training_days").array().notNull().default([]),
  preferredRestDays: integer("preferred_rest_days").array().notNull().default([]),
  availableEquipment: text("available_equipment").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Goals / Events ----------

export const eventsGoals = pgTable("events_goals", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  eventDate: date("event_date"),
  distanceMeters: integer("distance_meters"),
  goalTimeSeconds: integer("goal_time_seconds"),
  goalPaceSecondsPerKm: integer("goal_pace_seconds_per_km"),
  textGoal: text("text_goal"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Plan templates (reusable, immutable once copied) ----------

export const planTemplates = pgTable("plan_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  isSystem: boolean("is_system").notNull().default(false),
  name: text("name").notNull(),
  description: text("description"),
  programType: programTypeEnum("program_type").notNull(),
  durationWeeks: integer("duration_weeks"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const templateSessions = pgTable(
  "template_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    templateId: uuid("template_id")
      .notNull()
      .references(() => planTemplates.id, { onDelete: "cascade" }),
    dayOffset: integer("day_offset").notNull(),
    weekNumber: integer("week_number").notNull(),
    title: text("title").notNull(),
    sessionType: sessionTypeEnum("session_type").notNull(),
    runSubtype: runSubtypeEnum("run_subtype"),
    isOptional: boolean("is_optional").notNull().default(false),
    plannedDistanceMeters: integer("planned_distance_meters"),
    plannedDurationSeconds: integer("planned_duration_seconds"),
    targetPaceMinSecondsPerKm: integer("target_pace_min_seconds_per_km"),
    targetPaceMaxSecondsPerKm: integer("target_pace_max_seconds_per_km"),
    outdoorInstructions: text("outdoor_instructions"),
    treadmillInstructions: text("treadmill_instructions"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("template_sessions_template_id_idx").on(t.templateId)],
);

export const templateSessionSteps = pgTable(
  "template_session_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    templateSessionId: uuid("template_session_id")
      .notNull()
      .references(() => templateSessions.id, { onDelete: "cascade" }),
    stepOrder: integer("step_order").notNull(),
    stepType: stepTypeEnum("step_type").notNull(),
    distanceMeters: integer("distance_meters"),
    durationSeconds: integer("duration_seconds"),
    targetPaceMinSecondsPerKm: integer("target_pace_min_seconds_per_km"),
    targetPaceMaxSecondsPerKm: integer("target_pace_max_seconds_per_km"),
    targetEffort: text("target_effort"),
    repeatCount: integer("repeat_count"),
    notes: text("notes"),
  },
  (t) => [index("template_session_steps_session_id_idx").on(t.templateSessionId)],
);

// ---------- Training programs (independently editable after creation) ----------

export const trainingPrograms = pgTable(
  "training_programs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    programType: programTypeEnum("program_type").notNull(),
    status: programStatusEnum("status").notNull().default("upcoming"),
    isPrimary: boolean("is_primary").notNull().default(false),
    progressStatus: programProgressStatusEnum("progress_status").notNull().default("on_track"),
    eventGoalId: uuid("event_goal_id").references(() => eventsGoals.id, {
      onDelete: "set null",
    }),
    sourceTemplateId: uuid("source_template_id").references(() => planTemplates.id, {
      onDelete: "set null",
    }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    preferredTrainingDays: integer("preferred_training_days").array().notNull().default([]),
    preferredRestDays: integer("preferred_rest_days").array().notNull().default([]),
    availableEquipment: text("available_equipment").array().notNull().default([]),
    indoorOutdoorPreference: text("indoor_outdoor_preference"),
    distanceUnit: distanceUnitEnum("distance_unit").notNull().default("km"),
    paceFormat: paceFormatEnum("pace_format").notNull().default("min_per_km"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Enforce at most one primary program per user at the database level.
    uniqueIndex("training_programs_one_primary_per_user")
      .on(t.userId)
      .where(sql`${t.isPrimary} = true`),
    index("training_programs_user_id_idx").on(t.userId),
  ],
);

// ---------- Planned sessions (copied from templates, then independent) ----------

export const plannedSessions = pgTable(
  "planned_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    programId: uuid("program_id")
      .notNull()
      .references(() => trainingPrograms.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sessionType: sessionTypeEnum("session_type").notNull(),
    runSubtype: runSubtypeEnum("run_subtype"),
    status: sessionStatusEnum("status").notNull().default("planned"),
    isOptional: boolean("is_optional").notNull().default(false),
    scheduledDate: date("scheduled_date").notNull(),
    originalScheduledDate: date("original_scheduled_date").notNull(),
    plannedDistanceMeters: integer("planned_distance_meters"),
    plannedDurationSeconds: integer("planned_duration_seconds"),
    targetPaceMinSecondsPerKm: integer("target_pace_min_seconds_per_km"),
    targetPaceMaxSecondsPerKm: integer("target_pace_max_seconds_per_km"),
    outdoorInstructions: text("outdoor_instructions"),
    treadmillInstructions: text("treadmill_instructions"),
    notes: text("notes"),
    skipReason: text("skip_reason"),
    sourceTemplateSessionId: uuid("source_template_session_id").references(
      () => templateSessions.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("planned_sessions_program_id_idx").on(t.programId),
    index("planned_sessions_user_id_scheduled_date_idx").on(t.userId, t.scheduledDate),
  ],
);

export const sessionSteps = pgTable(
  "session_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    plannedSessionId: uuid("planned_session_id")
      .notNull()
      .references(() => plannedSessions.id, { onDelete: "cascade" }),
    stepOrder: integer("step_order").notNull(),
    stepType: stepTypeEnum("step_type").notNull(),
    distanceMeters: integer("distance_meters"),
    durationSeconds: integer("duration_seconds"),
    targetPaceMinSecondsPerKm: integer("target_pace_min_seconds_per_km"),
    targetPaceMaxSecondsPerKm: integer("target_pace_max_seconds_per_km"),
    targetEffort: text("target_effort"),
    repeatCount: integer("repeat_count"),
    notes: text("notes"),
  },
  (t) => [index("session_steps_planned_session_id_idx").on(t.plannedSessionId)],
);

// ---------- Workout logs (actuals — never overwrite the plan) ----------

export const workoutLogs = pgTable(
  "workout_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    plannedSessionId: uuid("planned_session_id").references(() => plannedSessions.id, {
      onDelete: "set null",
    }),
    workoutType: sessionTypeEnum("workout_type").notNull(),
    runSubtype: runSubtypeEnum("run_subtype"),
    performedAt: timestamp("performed_at", { withTimezone: true }).notNull(),
    location: locationTypeEnum("location"),
    distanceMeters: integer("distance_meters"),
    durationSeconds: integer("duration_seconds"),
    avgHeartRateBpm: integer("avg_heart_rate_bpm"),
    maxHeartRateBpm: integer("max_heart_rate_bpm"),
    rpe: numeric("rpe", { precision: 3, scale: 1 }),
    treadmillInclinePercent: numeric("treadmill_incline_percent", { precision: 4, scale: 1 }),
    elevationGainMeters: integer("elevation_gain_meters"),
    notes: text("notes"),
    hasPain: boolean("has_pain").notNull().default(false),
    painNotes: text("pain_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("workout_logs_user_id_performed_at_idx").on(t.userId, t.performedAt),
    index("workout_logs_planned_session_id_idx").on(t.plannedSessionId),
  ],
);

// ---------- Plan adjustments (audit trail for reschedule/skip/edit) ----------

export const planAdjustments = pgTable(
  "plan_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    plannedSessionId: uuid("planned_session_id")
      .notNull()
      .references(() => plannedSessions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    adjustmentType: adjustmentTypeEnum("adjustment_type").notNull(),
    previousDate: date("previous_date"),
    newDate: date("new_date"),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("plan_adjustments_planned_session_id_idx").on(t.plannedSessionId)],
);

// ---------- Integration connections (future Strava, etc.) ----------

export const integrationConnections = pgTable(
  "integration_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    provider: integrationProviderEnum("provider").notNull(),
    status: integrationStatusEnum("status").notNull().default("not_connected"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    externalAthleteId: text("external_athlete_id"),
    connectedAt: timestamp("connected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("integration_connections_user_provider_idx").on(t.userId, t.provider)],
);

// ---------- Relations ----------

export const trainingProgramsRelations = relations(trainingPrograms, ({ many, one }) => ({
  plannedSessions: many(plannedSessions),
  eventGoal: one(eventsGoals, {
    fields: [trainingPrograms.eventGoalId],
    references: [eventsGoals.id],
  }),
  sourceTemplate: one(planTemplates, {
    fields: [trainingPrograms.sourceTemplateId],
    references: [planTemplates.id],
  }),
}));

export const plannedSessionsRelations = relations(plannedSessions, ({ many, one }) => ({
  steps: many(sessionSteps),
  program: one(trainingPrograms, {
    fields: [plannedSessions.programId],
    references: [trainingPrograms.id],
  }),
  workoutLogs: many(workoutLogs),
}));

export const sessionStepsRelations = relations(sessionSteps, ({ one }) => ({
  plannedSession: one(plannedSessions, {
    fields: [sessionSteps.plannedSessionId],
    references: [plannedSessions.id],
  }),
}));

export const workoutLogsRelations = relations(workoutLogs, ({ one }) => ({
  plannedSession: one(plannedSessions, {
    fields: [workoutLogs.plannedSessionId],
    references: [plannedSessions.id],
  }),
}));

export const planTemplatesRelations = relations(planTemplates, ({ many }) => ({
  templateSessions: many(templateSessions),
}));

export const templateSessionsRelations = relations(templateSessions, ({ many, one }) => ({
  steps: many(templateSessionSteps),
  template: one(planTemplates, {
    fields: [templateSessions.templateId],
    references: [planTemplates.id],
  }),
}));

export const templateSessionStepsRelations = relations(templateSessionSteps, ({ one }) => ({
  templateSession: one(templateSessions, {
    fields: [templateSessionSteps.templateSessionId],
    references: [templateSessions.id],
  }),
}));
