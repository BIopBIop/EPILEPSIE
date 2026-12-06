// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MonthCalendar, { dayKey } from "@/components/ui/MonthCalendar";

afterEach(cleanup);

function renderDecember(props: Partial<Parameters<typeof MonthCalendar>[0]> = {}) {
  const handlers = { onMonthChange: vi.fn(), onSelect: vi.fn() };
  render(
    <MonthCalendar
      year={2026}
      month={11}
      intlLocale="fr-FR"
      previousLabel="Mois précédent"
      nextLabel="Mois suivant"
      selected={null}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe("dayKey", () => {
  it("écrit la date au format AAAA-MM-JJ (mois 0 = janvier)", () => {
    expect(dayKey(2026, 0, 5)).toBe("2026-01-05");
    expect(dayKey(2026, 11, 31)).toBe("2026-12-31");
  });
});

describe("MonthCalendar", () => {
  it("affiche le mois, ses 31 jours cliquables et complète les semaines avec les mois voisins", () => {
    renderDecember();
    expect(screen.getByRole("heading", { name: "Décembre 2026" })).toBeTruthy();
    const grid = document.querySelector("[data-calendar-grid]")!;
    expect(grid.querySelectorAll("button")).toHaveLength(31);
    // Le 1er décembre 2026 est un mardi : un seul jour de novembre avant, 3 jours de janvier après
    expect(grid.querySelectorAll('[data-outside="before"]')).toHaveLength(1);
    expect(grid.querySelectorAll('[data-outside="after"]')).toHaveLength(3);
    expect(grid.querySelector('[data-outside="before"]')!.getAttribute("aria-hidden")).toBe("true");
  });

  it("donne à chaque jour le nom fourni par getDay et signale le jour choisi et aujourd'hui", () => {
    renderDecember({
      selected: "2026-12-09",
      today: "2026-12-06",
      getDay: (key) => (key === "2026-12-09" ? { label: "9 décembre : 1 crise", markers: [{ color: "red" }] } : {}),
    });
    const ninth = screen.getByRole("button", { name: "9 décembre : 1 crise" });
    expect(ninth.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("6").closest("button")!.getAttribute("aria-current")).toBe("date");
  });

  it("transmet le jour cliqué et les changements de mois", async () => {
    const user = userEvent.setup();
    const { onSelect, onMonthChange } = renderDecember();
    await user.click(screen.getByText("15").closest("button")!);
    expect(onSelect).toHaveBeenCalledWith("2026-12-15");
    await user.click(screen.getByRole("button", { name: "Mois suivant" }));
    await user.click(screen.getByRole("button", { name: "Mois précédent" }));
    expect(onMonthChange.mock.calls).toEqual([[1], [-1]]);
  });
});
