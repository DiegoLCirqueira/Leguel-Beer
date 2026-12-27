import { describe, expect, it } from "vitest";
import { storageDatabaseUrl } from "./storage-database-url.js";

const DEV = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

describe("storageDatabaseUrl", () => {
  it("usa a URL explícita, com ou sem CI", () => {
    const explicit = "postgresql://postgres:postgres@host.docker.internal:54322/postgres";

    expect(storageDatabaseUrl({ TEST_STORAGE_DATABASE_URL: explicit })).toBe(explicit);
    expect(storageDatabaseUrl({ TEST_STORAGE_DATABASE_URL: explicit, CI: "true" })).toBe(explicit);
  });

  it.each(["true", "1"])(
    "no CI (CI=%s) usa o Postgres do Supabase local por desenho do ci.yml",
    (ci) => {
      expect(storageDatabaseUrl({ CI: ci })).toBe(DEV);
    },
  );

  it.each([{}, { CI: "" }, { CI: "false" }, { TEST_STORAGE_DATABASE_URL: "" }])(
    "fora do CI e sem URL explícita recusa, para não tocar o banco de desenvolvimento por acidente (%j)",
    (env) => {
      expect(() => storageDatabaseUrl(env)).toThrow(/TEST_STORAGE_DATABASE_URL/);
      expect(() => storageDatabaseUrl(env)).toThrow(/desenvolvimento/);
    },
  );
});
