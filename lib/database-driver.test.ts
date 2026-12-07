import { describe, expect, it } from "vitest";
import { isLocalDatabaseUrl, isNeonDatabaseUrl, selectDatabaseDriver } from "@/lib/database-driver";

const NEON = "postgresql://u:p@ep-calm-sky-123-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require";
const LOCAL = "postgresql://epilepsie:epilepsie@localhost:5432/epilepsie";

describe("isNeonDatabaseUrl", () => {
  it("reconnaît un hôte Neon, avec ou sans pooler", () => {
    expect(isNeonDatabaseUrl(NEON)).toBe(true);
    expect(isNeonDatabaseUrl(NEON.replace("-pooler", ""))).toBe(true);
  });

  it("refuse un hôte qui contient seulement le mot neon", () => {
    expect(isNeonDatabaseUrl("postgresql://u:p@neon.tech.example.com/db")).toBe(false);
    expect(isNeonDatabaseUrl(LOCAL)).toBe(false);
  });

  it("refuse une URL illisible", () => {
    expect(isNeonDatabaseUrl("pas une url")).toBe(false);
  });
});

describe("isLocalDatabaseUrl", () => {
  it("accepte localhost et 127.0.0.1", () => {
    expect(isLocalDatabaseUrl(LOCAL)).toBe(true);
    expect(isLocalDatabaseUrl("postgresql://u:p@127.0.0.1:5433/db")).toBe(true);
  });

  it("refuse une base hébergée ou une URL illisible", () => {
    expect(isLocalDatabaseUrl(NEON)).toBe(false);
    expect(isLocalDatabaseUrl("postgresql://u:p@db.example.com/db")).toBe(false);
    expect(isLocalDatabaseUrl("")).toBe(false);
  });
});

describe("selectDatabaseDriver", () => {
  it("choisit neon pour Neon et pg pour le reste", () => {
    expect(selectDatabaseDriver(NEON, "")).toBe("neon");
    expect(selectDatabaseDriver(LOCAL, "")).toBe("pg");
  });

  it("respecte DATABASE_DRIVER, quelle que soit la casse", () => {
    expect(selectDatabaseDriver(LOCAL, "NEON")).toBe("neon");
    expect(selectDatabaseDriver(NEON, " pg ")).toBe("pg");
  });

  it("refuse une valeur inconnue plutôt que de deviner", () => {
    expect(() => selectDatabaseDriver(LOCAL, "mysql")).toThrow("DATABASE_DRIVER invalide");
  });
});
