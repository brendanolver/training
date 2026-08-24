import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (the embedded fallback DB used only when no real Postgres DATABASE_URL
  // is set — see src/db/index.ts) loads its own wasm/data assets via
  // import.meta.url at runtime. Bundling it breaks that resolution, so it must
  // run as a plain Node dependency instead.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
