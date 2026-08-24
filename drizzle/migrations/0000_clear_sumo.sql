CREATE TYPE "public"."adjustment_type" AS ENUM('reschedule', 'skip', 'edit', 'unplanned_added', 'restore');--> statement-breakpoint
CREATE TYPE "public"."distance_unit" AS ENUM('km', 'mi');--> statement-breakpoint
CREATE TYPE "public"."integration_provider" AS ENUM('strava');--> statement-breakpoint
CREATE TYPE "public"."integration_status" AS ENUM('not_connected', 'connected', 'error');--> statement-breakpoint
CREATE TYPE "public"."location_type" AS ENUM('outdoor', 'treadmill', 'indoor', 'class', 'other');--> statement-breakpoint
CREATE TYPE "public"."pace_format" AS ENUM('min_per_km', 'min_per_mi');--> statement-breakpoint
CREATE TYPE "public"."program_progress_status" AS ENUM('on_track', 'possible', 'needs_reassessment', 'completed');--> statement-breakpoint
CREATE TYPE "public"."program_status" AS ENUM('upcoming', 'active', 'completed', 'archived');--> statement-breakpoint
CREATE TYPE "public"."program_type" AS ENUM('running', 'cycling', 'triathlon', 'strength', 'general_fitness', 'custom');--> statement-breakpoint
CREATE TYPE "public"."run_subtype" AS ENUM('easy', 'recovery', 'long', 'steady', 'tempo', 'intervals', 'goal_pace', 'race', 'other');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('planned', 'completed', 'skipped', 'rescheduled');--> statement-breakpoint
CREATE TYPE "public"."session_type" AS ENUM('run', 'cycle', 'strength', 'swim', 'walk', 'mobility', 'rest', 'other');--> statement-breakpoint
CREATE TYPE "public"."step_type" AS ENUM('warmup', 'work', 'recovery', 'cooldown', 'repeat');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"issuer" text NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events_goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"event_date" date,
	"distance_meters" integer,
	"goal_time_seconds" integer,
	"goal_pace_seconds_per_km" integer,
	"text_goal" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "integration_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"provider" "integration_provider" NOT NULL,
	"status" "integration_status" DEFAULT 'not_connected' NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"external_athlete_id" text,
	"connected_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"planned_session_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"adjustment_type" "adjustment_type" NOT NULL,
	"previous_date" date,
	"new_date" date,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"is_system" boolean DEFAULT false NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"program_type" "program_type" NOT NULL,
	"duration_weeks" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"program_id" uuid NOT NULL,
	"title" text NOT NULL,
	"session_type" "session_type" NOT NULL,
	"run_subtype" "run_subtype",
	"status" "session_status" DEFAULT 'planned' NOT NULL,
	"is_optional" boolean DEFAULT false NOT NULL,
	"scheduled_date" date NOT NULL,
	"original_scheduled_date" date NOT NULL,
	"planned_distance_meters" integer,
	"planned_duration_seconds" integer,
	"target_pace_min_seconds_per_km" integer,
	"target_pace_max_seconds_per_km" integer,
	"outdoor_instructions" text,
	"treadmill_instructions" text,
	"notes" text,
	"skip_reason" text,
	"source_template_session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"planned_session_id" uuid NOT NULL,
	"step_order" integer NOT NULL,
	"step_type" "step_type" NOT NULL,
	"distance_meters" integer,
	"duration_seconds" integer,
	"target_pace_min_seconds_per_km" integer,
	"target_pace_max_seconds_per_km" integer,
	"target_effort" text,
	"repeat_count" integer,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "template_session_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_session_id" uuid NOT NULL,
	"step_order" integer NOT NULL,
	"step_type" "step_type" NOT NULL,
	"distance_meters" integer,
	"duration_seconds" integer,
	"target_pace_min_seconds_per_km" integer,
	"target_pace_max_seconds_per_km" integer,
	"target_effort" text,
	"repeat_count" integer,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "template_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"day_offset" integer NOT NULL,
	"week_number" integer NOT NULL,
	"title" text NOT NULL,
	"session_type" "session_type" NOT NULL,
	"run_subtype" "run_subtype",
	"is_optional" boolean DEFAULT false NOT NULL,
	"planned_distance_meters" integer,
	"planned_duration_seconds" integer,
	"target_pace_min_seconds_per_km" integer,
	"target_pace_max_seconds_per_km" integer,
	"outdoor_instructions" text,
	"treadmill_instructions" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "training_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"program_type" "program_type" NOT NULL,
	"status" "program_status" DEFAULT 'upcoming' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"progress_status" "program_progress_status" DEFAULT 'on_track' NOT NULL,
	"event_goal_id" uuid,
	"source_template_id" uuid,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"preferred_training_days" integer[] DEFAULT '{}' NOT NULL,
	"preferred_rest_days" integer[] DEFAULT '{}' NOT NULL,
	"available_equipment" text[] DEFAULT '{}' NOT NULL,
	"indoor_outdoor_preference" text,
	"distance_unit" "distance_unit" DEFAULT 'km' NOT NULL,
	"pace_format" "pace_format" DEFAULT 'min_per_km' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"timezone" text DEFAULT 'Australia/Melbourne' NOT NULL,
	"distance_unit" "distance_unit" DEFAULT 'km' NOT NULL,
	"pace_format" "pace_format" DEFAULT 'min_per_km' NOT NULL,
	"default_treadmill_incline_percent" numeric(4, 1) DEFAULT '1.0' NOT NULL,
	"preferred_training_days" integer[] DEFAULT '{}' NOT NULL,
	"preferred_rest_days" integer[] DEFAULT '{}' NOT NULL,
	"available_equipment" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "workout_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"planned_session_id" uuid,
	"workout_type" "session_type" NOT NULL,
	"run_subtype" "run_subtype",
	"performed_at" timestamp with time zone NOT NULL,
	"location" "location_type",
	"distance_meters" integer,
	"duration_seconds" integer,
	"avg_heart_rate_bpm" integer,
	"max_heart_rate_bpm" integer,
	"rpe" numeric(3, 1),
	"treadmill_incline_percent" numeric(4, 1),
	"elevation_gain_meters" integer,
	"notes" text,
	"has_pain" boolean DEFAULT false NOT NULL,
	"pain_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events_goals" ADD CONSTRAINT "events_goals_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integration_connections" ADD CONSTRAINT "integration_connections_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_adjustments" ADD CONSTRAINT "plan_adjustments_planned_session_id_planned_sessions_id_fk" FOREIGN KEY ("planned_session_id") REFERENCES "public"."planned_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_adjustments" ADD CONSTRAINT "plan_adjustments_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_templates" ADD CONSTRAINT "plan_templates_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_sessions" ADD CONSTRAINT "planned_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_sessions" ADD CONSTRAINT "planned_sessions_program_id_training_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."training_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_sessions" ADD CONSTRAINT "planned_sessions_source_template_session_id_template_sessions_id_fk" FOREIGN KEY ("source_template_session_id") REFERENCES "public"."template_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_steps" ADD CONSTRAINT "session_steps_planned_session_id_planned_sessions_id_fk" FOREIGN KEY ("planned_session_id") REFERENCES "public"."planned_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_session_steps" ADD CONSTRAINT "template_session_steps_template_session_id_template_sessions_id_fk" FOREIGN KEY ("template_session_id") REFERENCES "public"."template_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_sessions" ADD CONSTRAINT "template_sessions_template_id_plan_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."plan_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_programs" ADD CONSTRAINT "training_programs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_programs" ADD CONSTRAINT "training_programs_event_goal_id_events_goals_id_fk" FOREIGN KEY ("event_goal_id") REFERENCES "public"."events_goals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_programs" ADD CONSTRAINT "training_programs_source_template_id_plan_templates_id_fk" FOREIGN KEY ("source_template_id") REFERENCES "public"."plan_templates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_logs" ADD CONSTRAINT "workout_logs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_logs" ADD CONSTRAINT "workout_logs_planned_session_id_planned_sessions_id_fk" FOREIGN KEY ("planned_session_id") REFERENCES "public"."planned_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_issuer_accountId_uidx" ON "account" USING btree ("issuer","account_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "integration_connections_user_provider_idx" ON "integration_connections" USING btree ("user_id","provider");--> statement-breakpoint
CREATE INDEX "plan_adjustments_planned_session_id_idx" ON "plan_adjustments" USING btree ("planned_session_id");--> statement-breakpoint
CREATE INDEX "planned_sessions_program_id_idx" ON "planned_sessions" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "planned_sessions_user_id_scheduled_date_idx" ON "planned_sessions" USING btree ("user_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "session_steps_planned_session_id_idx" ON "session_steps" USING btree ("planned_session_id");--> statement-breakpoint
CREATE INDEX "template_session_steps_session_id_idx" ON "template_session_steps" USING btree ("template_session_id");--> statement-breakpoint
CREATE INDEX "template_sessions_template_id_idx" ON "template_sessions" USING btree ("template_id");--> statement-breakpoint
CREATE UNIQUE INDEX "training_programs_one_primary_per_user" ON "training_programs" USING btree ("user_id") WHERE "training_programs"."is_primary" = true;--> statement-breakpoint
CREATE INDEX "training_programs_user_id_idx" ON "training_programs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "workout_logs_user_id_performed_at_idx" ON "workout_logs" USING btree ("user_id","performed_at");--> statement-breakpoint
CREATE INDEX "workout_logs_planned_session_id_idx" ON "workout_logs" USING btree ("planned_session_id");