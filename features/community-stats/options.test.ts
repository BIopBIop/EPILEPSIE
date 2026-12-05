import { describe, expect, it } from "vitest";
import { AGE_BRACKETS, ageBracketAt, ageBracketLabel } from "@/features/community-stats/options";

describe("ageBracketAt", () => {
  it.each([
    [0, "UNDER_12"],
    [11, "UNDER_12"],
    [12, "12_17"],
    [17, "12_17"],
    [18, "18_25"],
    [25, "18_25"],
    [26, "26_35"],
    [35, "26_35"],
    [36, "36_45"],
    [45, "36_45"],
    [46, "46_60"],
    [60, "46_60"],
    [61, "OVER_60"],
    [99, "OVER_60"],
  ])("âge %i -> %s", (age, code) => {
    expect(ageBracketAt(2000, 2000 + age)).toBe(code);
  });

  it("sans année de naissance ou avec une crise avant la naissance : non renseigné", () => {
    expect(ageBracketAt(null, 2026)).toBe("UNKNOWN");
    expect(ageBracketAt(2020, 2019)).toBe("UNKNOWN");
    expect(ageBracketLabel("UNKNOWN")).toBe("Âge non renseigné");
  });

  it("propose les sept tranches demandées", () => {
    expect(AGE_BRACKETS.map((b) => b.label)).toEqual([
      "Moins de 12 ans",
      "12 à 17 ans",
      "18 à 25 ans",
      "26 à 35 ans",
      "36 à 45 ans",
      "46 à 60 ans",
      "Plus de 60 ans",
    ]);
  });
});
