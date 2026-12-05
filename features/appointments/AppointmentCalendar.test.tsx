// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/appointments/actions", () => ({
  addAppointment: vi.fn(),
  deleteAppointment: vi.fn(),
  updateAppointment: vi.fn(),
}));

import AppointmentCalendar from "@/features/appointments/AppointmentCalendar";
import { addAppointment, deleteAppointment, updateAppointment } from "@/features/appointments/actions";
import { fakeAppointment } from "@/features/appointments/fixtures";
import { fail } from "@/lib/action-result";

const now = { date: "2026-12-05", time: "12:00" };
const future = fakeAppointment({ id: "f1", date: "2026-12-20", time: "09:30", reminder: "48h" });
const past = fakeAppointment({ id: "p1", type: "EEG", date: "2026-11-02", time: "08:00", observations: "Tracé fictif" });

function setup() {
  return render(<AppointmentCalendar initialAppointments={[future, past]} seizures={[]} now={now} />);
}

const upcomingSection = () => screen.getByRole("region", { name: /À venir/ });
const historySection = () => screen.getByRole("region", { name: /Historique/ });

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("AppointmentCalendar", () => {
  it("sépare les rendez-vous à venir de l'historique", () => {
    setup();
    expect(within(upcomingSection()).getByText(/Consultation neurologique · 20\/12\/2026 à 09:30/)).toBeTruthy();
    expect(within(upcomingSection()).getByText("Rappel : 48 heures avant")).toBeTruthy();
    expect(within(historySection()).getByText(/EEG · 02\/11\/2026 à 08:00/)).toBeTruthy();
    expect(within(historySection()).getByText("Tracé fictif")).toBeTruthy();
  });

  it("annonce le nombre de rendez-vous d'un jour sans passer par la couleur", () => {
    setup();
    expect(screen.getByRole("button", { name: "20 Décembre : 1 rendez-vous" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "21 Décembre" })).toBeTruthy();
  });

  it("ajoute un rendez-vous depuis un jour du calendrier", async () => {
    const created = fakeAppointment({ id: "n1", date: "2026-12-10", time: "09:00", type: "IRM", professional: "" });
    vi.mocked(addAppointment).mockResolvedValue({ ok: true, data: created });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "10 Décembre" }));
    await user.click(screen.getByRole("button", { name: "+ Ajouter un rendez-vous ce jour" }));
    await user.selectOptions(screen.getByLabelText("Type de rendez-vous"), "IRM");
    await user.click(screen.getByRole("button", { name: "Ajouter le rendez-vous" }));

    expect(vi.mocked(addAppointment).mock.calls[0][0]).toMatchObject({ date: "2026-12-10", type: "IRM" });
    expect(within(upcomingSection()).getByText(/IRM · 10\/12\/2026 à 09:00/)).toBeTruthy();
  });

  it("garde le formulaire ouvert et affiche le message du serveur en cas de refus", async () => {
    vi.mocked(addAppointment).mockResolvedValue(fail("rate_limited"));
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "+ Nouveau rendez-vous" }));
    await user.click(screen.getByRole("button", { name: "Ajouter le rendez-vous" }));

    expect(screen.getByRole("alert").textContent).toMatch(/Trop de demandes/);
    expect(screen.getByRole("button", { name: "Ajouter le rendez-vous" })).toBeTruthy();
  });

  it("valide le formulaire avant l'envoi", async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "+ Nouveau rendez-vous" }));
    await user.clear(screen.getByLabelText("Heure"));
    await user.click(screen.getByRole("button", { name: "Ajouter le rendez-vous" }));

    expect(screen.getByRole("alert").textContent).toBe("Heure invalide");
    expect(addAppointment).not.toHaveBeenCalled();
  });

  it("modifie les observations d'un rendez-vous passé", async () => {
    vi.mocked(updateAppointment).mockResolvedValue({ ok: true, data: { ...past, observations: "Nouvelle note" } });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Modifier le rendez-vous EEG du 02/11/2026 à 08:00" }));
    const field = screen.getByLabelText("Observations après la consultation");
    await user.clear(field);
    await user.type(field, "Nouvelle note");
    await user.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(vi.mocked(updateAppointment).mock.calls[0][0]).toBe("p1");
    expect(within(historySection()).getByText("Nouvelle note")).toBeTruthy();
  });

  it("supprime un rendez-vous après confirmation", async () => {
    vi.mocked(deleteAppointment).mockResolvedValue({ ok: true, data: null });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Supprimer le rendez-vous EEG du 02/11/2026 à 08:00" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Supprimer" }));

    expect(deleteAppointment).toHaveBeenCalledWith("p1");
    expect(within(historySection()).getByText("Aucun rendez-vous passé.")).toBeTruthy();
  });

  it("génère un récapitulatif modifiable avant la consultation", async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole("button", { name: "Préparer la consultation Consultation neurologique du 20/12/2026 à 09:30" }),
    );
    const recap = screen.getByLabelText("Récapitulatif modifiable") as HTMLTextAreaElement;
    expect(recap.value).toContain("Nombre de crises enregistrées : 0");

    await user.type(recap, " Ajout");
    expect(recap.value.endsWith(" Ajout")).toBe(true);
  });
});
