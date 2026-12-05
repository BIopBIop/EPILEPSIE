import { describe, expect, it } from "vitest";
import { statsConsentSchema } from "@/features/community-stats/schemas";

const schema = statsConsentSchema(2026);

describe("statsConsentSchema", () => {
  it("accepte un accord avec ou sans année de naissance, et un refus", () => {
    expect(schema.safeParse({ consented: true, birthYear: 1990 }).success).toBe(true);
    expect(schema.safeParse({ consented: true, birthYear: null }).success).toBe(true);
    expect(schema.safeParse({ consented: false, birthYear: null }).success).toBe(true);
  });

  it("refuse une année hors bornes, non entière ou un champ en trop", () => {
    expect(schema.safeParse({ consented: true, birthYear: 1899 }).success).toBe(false);
    expect(schema.safeParse({ consented: true, birthYear: 2027 }).success).toBe(false);
    expect(schema.safeParse({ consented: true, birthYear: 1990.5 }).success).toBe(false);
    expect(schema.safeParse({ consented: "oui", birthYear: null }).success).toBe(false);
    expect(schema.safeParse({ consented: true, birthYear: null, userId: "autre" }).success).toBe(false);
  });
});
