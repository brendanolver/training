/**
 * Canonical internal storage units, per the product spec:
 *  - distances: metres
 *  - durations: seconds
 *  - paces: seconds per kilometre
 * Everything in this file formats those internal values for display, or converts
 * user input back into internal units. Never store a formatted/derived value.
 */

export function metersToKm(meters: number): number {
  return meters / 1000;
}

export function kmToMeters(km: number): number {
  return Math.round(km * 1000);
}

/** "5.0" -> "5.0 km", trims trailing zero only when it's a whole number of km. */
export function formatDistanceKm(meters: number | null | undefined): string {
  if (meters == null) return "—";
  const km = metersToKm(meters);
  const rounded = Math.round(km * 100) / 100;
  const display = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2).replace(/0$/, "");
  return `${display} km`;
}

/** durationSeconds -> "32:27" (mm:ss) or "1:04:05" (h:mm:ss) for >= 1 hour. */
export function formatDuration(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null || Number.isNaN(totalSeconds)) return "—";
  const seconds = Math.round(totalSeconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "32:27" or "1:04:05" -> seconds. Returns null if unparsable. */
export function parseDurationToSeconds(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(":").map((p) => Number(p));
  if (parts.some((p) => Number.isNaN(p))) return null;
  if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  }
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  }
  return null;
}

/** Derives pace (seconds/km) from duration and distance. Never persisted — always derived. */
export function calculatePaceSecondsPerKm(
  durationSeconds: number | null | undefined,
  distanceMeters: number | null | undefined,
): number | null {
  if (!durationSeconds || !distanceMeters) return null;
  const km = metersToKm(distanceMeters);
  if (km <= 0) return null;
  return durationSeconds / km;
}

/** secondsPerKm -> "5:41/km" */
export function formatPace(secondsPerKm: number | null | undefined): string {
  if (secondsPerKm == null || Number.isNaN(secondsPerKm) || secondsPerKm <= 0) return "—";
  const rounded = Math.round(secondsPerKm);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${String(s).padStart(2, "0")}/km`;
}

/** Formats a min/max pace range, e.g. "5:45–5:50/km". Falls back gracefully if one side is missing. */
export function formatPaceRange(
  minSecondsPerKm: number | null | undefined,
  maxSecondsPerKm: number | null | undefined,
): string {
  const min = minSecondsPerKm != null ? formatPace(minSecondsPerKm).replace("/km", "") : null;
  const max = maxSecondsPerKm != null ? formatPace(maxSecondsPerKm).replace("/km", "") : null;
  if (min && max) return `${min}–${max}/km`;
  if (min) return `${min}/km`;
  if (max) return `${max}/km`;
  return "—";
}

/** "5:41" -> 341 seconds. Returns null if unparsable. */
export function parsePaceToSecondsPerKm(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const clean = trimmed.replace(/\/km$/i, "").trim();
  const parts = clean.split(":").map((p) => Number(p));
  if (parts.length !== 2 || parts.some((p) => Number.isNaN(p))) return null;
  const [m, s] = parts;
  return m * 60 + s;
}

/** Australian date format, e.g. "24 Aug 2026". */
export function formatDateAu(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Australia/Melbourne",
  }).format(d);
}

export function formatDateTimeAu(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Melbourne",
  }).format(d);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00`);
  const to = new Date(`${toIso}T00:00:00`);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

/** A Date/timestamp's calendar date (YYYY-MM-DD) as seen in the given IANA timezone. */
export function dateInTimezone(date: Date, timeZone = "Australia/Melbourne"): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/** Today's date as YYYY-MM-DD in the given IANA timezone (default Melbourne). */
export function todayInTimezone(timeZone = "Australia/Melbourne"): string {
  return dateInTimezone(new Date(), timeZone);
}
