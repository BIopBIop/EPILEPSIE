import { describe, expect, it } from "vitest";
import { INSETS, REGION_PATHS } from "@/features/information/neurologists/region-paths";
import {
  departmentFromCommune,
  departmentsOf,
  DEPARTMENTS,
  REGION_SLUGS,
  REGIONS,
} from "@/features/information/neurologists/regions";

describe("régions et départements", () => {
  it("couvre les 18 régions, dont 5 d'outre-mer en encart", () => {
    expect(REGIONS).toHaveLength(18);
    expect(REGIONS.map((r) => r.slug).toSorted()).toEqual([...REGION_SLUGS].toSorted());
    expect(INSETS.map((inset) => inset.slug)).toEqual(REGIONS.filter((r) => r.overseas).map((r) => r.slug));
  });

  it("a un tracé pour chaque région", () => {
    for (const slug of REGION_SLUGS) expect(REGION_PATHS[slug]).toMatch(/^M[\d. L]+Z/);
  });

  it("range les 101 départements dans une région, chaque région en ayant au moins un", () => {
    expect(DEPARTMENTS).toHaveLength(101);
    expect(new Set(DEPARTMENTS.map((d) => d.code)).size).toBe(101);
    for (const slug of REGION_SLUGS) expect(departmentsOf(slug).length).toBeGreaterThan(0);
  });

  it("déduit le département d'un code commune", () => {
    expect(departmentFromCommune("35238")?.code).toBe("35");
    expect(departmentFromCommune("2B033")?.region).toBe("corse");
    expect(departmentFromCommune("97611")?.region).toBe("mayotte");
    expect(departmentFromCommune("97701")).toBeUndefined();
    expect(departmentFromCommune("99999")).toBeUndefined();
    expect(departmentFromCommune("")).toBeUndefined();
  });
});
