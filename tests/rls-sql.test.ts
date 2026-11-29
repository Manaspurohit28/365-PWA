import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Database Migration & RLS Security Policies", () => {
  const schemaPath = path.resolve(__dirname, "../supabase/migrations/20261128000001_initial_schema.sql");
  const vocabPath = path.resolve(__dirname, "../supabase/migrations/20261128000002_seed_vocabulary.sql");

  it("should have migration files present and non-empty", () => {
    expect(fs.existsSync(schemaPath)).toBe(true);
    expect(fs.existsSync(vocabPath)).toBe(true);
    expect(fs.statSync(schemaPath).size).toBeGreaterThan(100);
    expect(fs.statSync(vocabPath).size).toBeGreaterThan(1000);
  });

  it("should enforce Row Level Security (RLS) on every user table", () => {
    const schemaSql = fs.readFileSync(schemaPath, "utf-8");
    expect(schemaSql).toContain("ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;");
    expect(schemaSql).toContain("ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;");
    expect(schemaSql).toContain("ALTER TABLE public.vocabulary_progress ENABLE ROW LEVEL SECURITY;");
    expect(schemaSql).toContain("ALTER TABLE public.sync_metadata ENABLE ROW LEVEL SECURITY;");
  });

  it("should enforce strict owner isolation checking auth.uid()", () => {
    const schemaSql = fs.readFileSync(schemaPath, "utf-8");
    expect(schemaSql).toContain("auth.uid() = user_id");
    expect(schemaSql).toContain("auth.uid() = id");
    // Ensure no client bypass
    expect(schemaSql).not.toContain("service_role");
  });

  it("should seed exactly 365 vocabulary records in 002_seed_vocabulary.sql", () => {
    const vocabSql = fs.readFileSync(vocabPath, "utf-8");
    // Count occurrences of UUIDs or entries
    const matches = vocabSql.match(/\('[0-9a-fA-F-]+', \d+,/g);
    expect(matches?.length).toBe(365);
  });
});
