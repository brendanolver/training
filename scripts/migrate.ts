import "dotenv/config";

async function main() {
  const databaseUrl = process.env.DATABASE_URL ?? "pglite://./.data/local.db";

  if (databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://")) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const postgres = (await import("postgres")).default;
    const client = postgres(databaseUrl, { max: 1 });
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "./drizzle/migrations" });
    await client.end();
  } else {
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const { PGlite } = await import("@electric-sql/pglite");
    const dataDir = databaseUrl.replace(/^pglite:\/\//, "") || "./.data/local.db";
    const client = new PGlite(dataDir);
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "./drizzle/migrations" });
  }

  console.log(`Migrations applied against ${databaseUrl}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
