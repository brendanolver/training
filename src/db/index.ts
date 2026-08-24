import { mkdirSync } from "node:fs";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL ?? "pglite://./.data/local.db";

/**
 * Two drivers are supported behind one DATABASE_URL:
 *  - postgres:// or postgresql:// -> real Postgres (Railway in production, or any
 *    local/dev Postgres instance) via postgres.js.
 *  - anything else (default: pglite://./.data/local.db) -> an embedded, file-backed
 *    Postgres-compatible engine (PGlite) that needs no local Postgres install.
 *    This exists purely so the app runs locally out of the box; it is never used
 *    in production, where DATABASE_URL always points at Railway PostgreSQL.
 */
function createDb() {
  if (databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://")) {
    const client = postgres(databaseUrl, { max: 10 });
    return drizzlePostgres(client, { schema });
  }

  const dataDir = databaseUrl.replace(/^pglite:\/\//, "") || "./.data/local.db";
  // PGlite requires the parent directory to already exist.
  const parentDir = dataDir.split("/").slice(0, -1).join("/") || ".";
  mkdirSync(parentDir, { recursive: true });
  const client = new PGlite(dataDir);
  return drizzlePglite(client, { schema });
}

export const db = createDb();
export type Database = typeof db;
