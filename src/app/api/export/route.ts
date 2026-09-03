import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { exportDataAction, exportCoachSummaryAction } from "@/lib/actions/settings";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

// Authenticated-only (never public): requires a valid session, scoped to that user.
export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formatParam = request.nextUrl.searchParams.get("format");
  const format = formatParam === "csv" ? "csv" : formatParam === "markdown" ? "markdown" : "json";
  const date = new Date().toISOString().slice(0, 10);

  if (format === "markdown") {
    const markdown = await exportCoachSummaryAction();
    return new NextResponse(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="training-tracker-summary-${date}.md"`,
      },
    });
  }

  if (format === "json") {
    const json = await exportDataAction();
    return new NextResponse(json, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="training-tracker-export-${date}.json"`,
      },
    });
  }

  const logs = await db.query.workoutLogs.findMany({ where: eq(schema.workoutLogs.userId, session.user.id) });
  const header = [
    "date",
    "type",
    "run_subtype",
    "location",
    "distance_km",
    "duration_seconds",
    "avg_pace_sec_per_km",
    "avg_hr",
    "max_hr",
    "rpe",
    "notes",
  ];
  const rows = logs.map((l) => {
    const distanceKm = l.distanceMeters != null ? l.distanceMeters / 1000 : "";
    const pace = l.distanceMeters && l.durationSeconds ? Math.round(l.durationSeconds / (l.distanceMeters / 1000)) : "";
    return [
      l.performedAt.toISOString(),
      l.workoutType,
      l.runSubtype ?? "",
      l.location ?? "",
      distanceKm,
      l.durationSeconds ?? "",
      pace,
      l.avgHeartRateBpm ?? "",
      l.maxHeartRateBpm ?? "",
      l.rpe ?? "",
      csvEscape(l.notes ?? ""),
    ].join(",");
  });
  const csv = [header.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="training-tracker-workouts-${date}.csv"`,
    },
  });
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
