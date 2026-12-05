import { describe, expect, it } from "vitest";
import { parseFilters } from "@/features/community-stats/filters";

describe("parseFilters", () => {
  it("lit la période, la tranche d'âge et le type", () => {
    expect(parseFilters({ periode: "12m", age: "18_25" })).toEqual({
      period: "12m",
      age: "18_25",
      type: "all",
      conflict: false,
    });
    expect(parseFilters({ periode: "30d", type: "FOCAL" }).type).toBe("FOCAL");
  });

  it("remplace toute valeur inconnue par « tout »", () => {
    expect(parseFilters({ periode: "1j", age: "'; DROP", type: ["x"] })).toEqual({
      period: "all",
      age: "all",
      type: "all",
      conflict: false,
    });
  });

  it("refuse de croiser l'âge et le type : le type est ignoré et signalé", () => {
    expect(parseFilters({ age: "18_25", type: "FOCAL" })).toEqual({
      period: "all",
      age: "18_25",
      type: "all",
      conflict: true,
    });
  });
});
