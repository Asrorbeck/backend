import { readFileSync } from "fs";
import { join } from "path";
import { db } from "@/config/database";

async function runMigrations() {
  try {
    console.log("Starting database migrations...");

    // Read migration file
    const migrationPath = join(__dirname, "001_create_tables.sql");
    const migrationSQL = readFileSync(migrationPath, "utf8");

    // Execute migration
    await db.query(migrationSQL);

    console.log("✅ Database migrations completed successfully");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await db.closePool();
  }
}

runMigrations();

