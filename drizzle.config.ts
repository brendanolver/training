import { defineConfig } from "drizzle-kit";
import "dotenv/config";

// `drizzle-kit generate` only reads schema files and never opens this connection,
// so a syntactically-valid placeholder is fine when no real Postgres is configured.
// `drizzle-kit push` / `studio` DO need a real, reachable Postgres DATABASE_URL.
const databaseUrl =
  process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("postgres")
    ? process.env.DATABASE_URL
    : "postgresql://placeholder:placeholder@localhost:5432/placeholder";

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});
