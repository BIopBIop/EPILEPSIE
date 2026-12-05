// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import CommunityStatsDashboard from "@/features/community-stats/CommunityStatsDashboard";
import { computeCommunityStats } from "@/features/community-stats/compute";
import { parseFilters } from "@/features/community-stats/filters";
import type { Participant } from "@/features/community-stats/types";

afterEach(cleanup);

const NOW = new Date("2026-12-05T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

// 12 participants fictifs : crises focales récentes, absences anciennes, un traitement chacun
const participants: Participant[] = Array.from({ length: 12 }, () => ({
  birthYear: 1990,
  medicationNames: ["Keppra 500 mg"],
  seizures: [
    { occurredAt: daysAgo(3), timeZone: "Europe/Paris", type: "FOCAL", triggers: ["STRESS"] },
    { occurredAt: daysAgo(100), timeZone: "Europe/Paris", type: "ABSENCE", triggers: [] },
  ],
}));

describe("CommunityStatsDashboard", () => {
  it("affiche les indicateurs, les répartitions, les traitements et la méthode", () => {
    const snapshot = computeCommunityStats({ registeredUsers: 50, participants }, NOW);
    render(<CommunityStatsDashboard snapshot={snapshot} filters={parseFilters({})} />);

    expect(screen.getByText("Utilisateurs inscrits").nextSibling?.textContent).toBe("50");
    expect(screen.getByText("Participants aux statistiques").nextSibling?.textContent).toBe("12");
    expect(screen.getByText("Crises enregistrées").nextSibling?.textContent).toBe("24");
    expect(screen.getByText("Crises des 30 derniers jours").nextSibling?.textContent).toBe("12");
    expect(screen.getByRole("img", { name: "Répartition des types de crises" })).toBeTruthy();
    expect(screen.getByText("Lévétiracétam")).toBeTruthy();
    expect(screen.getByText(/ne démontrent\s+aucun lien de cause à effet/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "D'où viennent ces chiffres ?" })).toBeTruthy();
  });

  it("n'affiche que les compteurs d'utilisateurs sous 10 participants", () => {
    const snapshot = computeCommunityStats({ registeredUsers: 20, participants: participants.slice(0, 5) }, NOW);
    render(<CommunityStatsDashboard snapshot={snapshot} filters={parseFilters({})} />);
    expect(screen.getByText(/s'afficheront quand au moins 10 personnes/)).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("désactive les filtres sans effectif suffisant et signale un croisement refusé", () => {
    const snapshot = computeCommunityStats({ registeredUsers: 50, participants }, NOW);
    render(<CommunityStatsDashboard snapshot={snapshot} filters={parseFilters({ age: "36_45", type: "FOCAL" })} />);
    const option = screen.getByRole("option", { name: /Moins de 12 ans/ }) as HTMLOptionElement;
    expect(option.disabled).toBe(true);
    expect(option.textContent).toContain("effectif insuffisant");
    expect(screen.getByRole("status").textContent).toContain("ne peut pas être combiné");
  });
});
