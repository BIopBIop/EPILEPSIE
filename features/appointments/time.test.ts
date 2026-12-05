import { describe, expect, it } from "vitest";
import { formatDate, isUpcoming, localNow } from "@/features/appointments/time";

describe("localNow", () => {
  it("donne la date et l'heure de Paris, pas celles du serveur", () => {
    // 23 h 30 UTC en hiver = 0 h 30 le lendemain à Paris
    expect(localNow(new Date("2026-12-05T23:30:00Z"))).toEqual({ date: "2026-12-06", time: "00:30" });
    // Heure d'été : UTC+2
    expect(localNow(new Date("2026-07-01T08:05:00Z"))).toEqual({ date: "2026-07-01", time: "10:05" });
  });
});

describe("isUpcoming", () => {
  const now = { date: "2026-12-05", time: "14:00" };
  it("compare la date puis l'heure", () => {
    expect(isUpcoming({ date: "2026-12-05", time: "14:00" }, now)).toBe(true);
    expect(isUpcoming({ date: "2026-12-05", time: "13:59" }, now)).toBe(false);
    expect(isUpcoming({ date: "2026-12-06", time: "08:00" }, now)).toBe(true);
    expect(isUpcoming({ date: "2026-11-30", time: "23:00" }, now)).toBe(false);
  });
});

describe("formatDate", () => {
  it("affiche JJ/MM/AAAA", () => {
    expect(formatDate("2026-03-09")).toBe("09/03/2026");
  });
});
