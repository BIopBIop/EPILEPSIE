// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/medications/actions", () => ({
  addMedication: vi.fn(),
  updateMedication: vi.fn(),
  setMedicationArchived: vi.fn(),
  deleteMedication: vi.fn(),
  recordIntake: vi.fn(),
  cancelIntake: vi.fn(),
}));

import MedicationTracker from "@/features/medications/MedicationTracker";
import {
  addMedication,
  cancelIntake,
  deleteMedication,
  recordIntake,
  setMedicationArchived,
  updateMedication,
} from "@/features/medications/actions";
import { fakeIntake, fakeMedication } from "@/features/medications/fixtures";
import { fail } from "@/lib/action-result";
import type { Medication, MedicationIntake } from "@/features/medications/types";

const now = { date: "2026-12-05", time: "12:00" };
const daily = fakeMedication({ remindersEnabled: true });
const archived = fakeMedication({ id: "m3", name: "Ancien fictif", archived: true });

function setup(medications: Medication[] = [daily, archived], intakes: MedicationIntake[] = []) {
  return render(<MedicationTracker initialMedications={medications} initialIntakes={intakes} now={now} historyDays={30} />);
}

const region = (name: RegExp) => screen.getByRole("region", { name });

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("MedicationTracker", () => {
  it("affiche les prises du jour, le rappel dû et sépare actifs et archivés", () => {
    setup();
    const today = region(/Prises du jour/);
    expect(within(today).getByText("08:00 · Médicament fictif A")).toBeTruthy();
    expect(within(today).getByText("20:00 · Médicament fictif A")).toBeTruthy();
    // 08:00 est passée et non renseignée ; 20:00 n'est pas encore atteinte
    expect(within(region(/Rappels/)).getByText("Prise prévue à 08:00 : Médicament fictif A")).toBeTruthy();
    expect(within(region(/Rappels/)).queryByText(/20:00/)).toBeNull();
    expect(within(region(/Traitements actifs \(1\)/)).getByText("Tous les jours à 08:00 et 20:00")).toBeTruthy();
    expect(within(region(/Traitements actifs/)).getByText(/Prochaines prises : 05\/12\/2026 à 20:00/)).toBeTruthy();
    expect(within(region(/Traitements archivés \(1\)/)).getByText(/Ancien fictif/)).toBeTruthy();
  });

  it("enregistre une prise effectuée : statut affiché, rappel retiré, historique mis à jour", async () => {
    vi.mocked(recordIntake).mockResolvedValue({ ok: true, data: fakeIntake({ recordedAt: "2026-12-05T11:02:00.000Z" }) });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Prise effectuée : Médicament fictif A à 08:00" }));

    expect(vi.mocked(recordIntake).mock.calls[0][0]).toEqual({ medicationId: "m1", date: "2026-12-05", time: "08:00", status: "taken" });
    expect(screen.queryByRole("region", { name: /Rappels/ })).toBeNull();
    expect(within(region(/Prises du jour/)).getByText(/enregistrée le 05\/12\/2026 à 12:02/)).toBeTruthy();
    const history = region(/Historique des prises/);
    expect(within(history).getByText("08:00 · Médicament fictif A")).toBeTruthy();
    expect(within(history).getByText("Prise effectuée")).toBeTruthy();
  });

  it("signale une prise oubliée puis annule l'enregistrement", async () => {
    vi.mocked(recordIntake).mockResolvedValue({ ok: true, data: fakeIntake({ status: "missed" }) });
    vi.mocked(cancelIntake).mockResolvedValue({ ok: true, data: null });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Prise oubliée : Médicament fictif A à 08:00" }));
    expect(within(region(/Prises du jour/)).getByText("Prise oubliée", { selector: "span" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Annuler l'enregistrement de la prise Médicament fictif A à 08:00" }));
    expect(vi.mocked(cancelIntake)).toHaveBeenCalledWith("i1");
    expect(within(region(/Historique des prises/)).getByText("Aucune prise enregistrée.")).toBeTruthy();
  });

  it("affiche le refus du serveur", async () => {
    vi.mocked(recordIntake).mockResolvedValue(fail("rate_limited"));
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Prise effectuée : Médicament fictif A à 08:00" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Trop de demandes/);
  });

  it("ajoute un traitement « certains jours » validé avant l'envoi", async () => {
    const created = fakeMedication({ id: "m2", name: "Nouveau fictif", frequency: "weekly", weekDays: [1], times: ["09:00"] });
    vi.mocked(addMedication).mockResolvedValue({ ok: true, data: created });
    const user = userEvent.setup();
    setup([]);

    await user.click(screen.getByRole("button", { name: "+ Ajouter un traitement" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Nom du médicament"), "Nouveau fictif");
    await user.type(within(dialog).getByLabelText(/Dose par prise/), "abc");
    await user.selectOptions(within(dialog).getByLabelText("Fréquence"), "weekly");
    await user.click(within(dialog).getByRole("button", { name: "Ajouter le traitement" }));
    // Validation locale : rien n'est envoyé
    expect(within(dialog).getByRole("alert").textContent).toMatch(/^Dose invalide/);
    expect(addMedication).not.toHaveBeenCalled();

    await user.clear(within(dialog).getByLabelText(/Dose par prise/));
    await user.type(within(dialog).getByLabelText(/Dose par prise/), "12,5");
    await user.click(within(dialog).getByRole("button", { name: "Ajouter le traitement" }));
    expect(within(dialog).getByRole("alert").textContent).toBe("Choisis au moins un jour de prise.");

    await user.click(within(dialog).getByLabelText("Lundi"));
    await user.click(within(dialog).getByRole("button", { name: "Ajouter le traitement" }));
    expect(vi.mocked(addMedication).mock.calls[0][0]).toMatchObject({ name: "Nouveau fictif", dose: "12,5", frequency: "weekly", weekDays: [1] });
    expect(within(region(/Traitements actifs \(1\)/)).getByText("Lundi à 09:00")).toBeTruthy();
  });

  it("modifie un traitement existant", async () => {
    vi.mocked(updateMedication).mockResolvedValue({ ok: true, data: { ...daily, dose: "750" } });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Modifier le traitement Médicament fictif A" }));
    const dose = within(screen.getByRole("dialog")).getByLabelText(/Dose par prise/);
    expect((dose as HTMLInputElement).value).toBe("500");
    await user.clear(dose);
    await user.type(dose, "750");
    await user.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(vi.mocked(updateMedication).mock.calls[0]).toEqual(["m1", expect.objectContaining({ dose: "750" })]);
    expect(within(region(/Traitements actifs/)).getByText("Médicament fictif A · 750 mg")).toBeTruthy();
  });

  it("archive un traitement : plus de prise prévue ni de rappel", async () => {
    vi.mocked(setMedicationArchived).mockResolvedValue({ ok: true, data: { ...daily, archived: true } });
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Archiver le traitement Médicament fictif A" }));
    expect(vi.mocked(setMedicationArchived)).toHaveBeenCalledWith("m1", true);
    expect(within(region(/Prises du jour/)).getByText("Aucune prise prévue aujourd'hui.")).toBeTruthy();
    expect(screen.queryByRole("region", { name: /Rappels/ })).toBeNull();
    expect(within(region(/Traitements archivés \(2\)/)).getByRole("button", { name: "Réactiver le traitement Médicament fictif A" })).toBeTruthy();
  });

  it("supprime un traitement après confirmation, avec son historique", async () => {
    vi.mocked(deleteMedication).mockResolvedValue({ ok: true, data: null });
    const user = userEvent.setup();
    setup([daily], [fakeIntake({ scheduledDate: "2026-12-04" })]);

    expect(within(region(/Historique des prises/)).getByText("04/12/2026")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Supprimer le traitement Médicament fictif A" }));
    await user.click(within(screen.getByRole("dialog", { name: "Supprimer ce traitement ?" })).getByRole("button", { name: "Supprimer" }));

    expect(vi.mocked(deleteMedication)).toHaveBeenCalledWith("m1");
    expect(within(region(/Traitements actifs \(0\)/)).getByText("Aucun traitement actif.")).toBeTruthy();
    expect(within(region(/Historique des prises/)).getByText("Aucune prise enregistrée.")).toBeTruthy();
  });

  it("enregistre une prise « si besoin » sans horaire prévu", async () => {
    const asNeeded = fakeMedication({ id: "m4", name: "Secours fictif", frequency: "as_needed", times: [] });
    vi.mocked(recordIntake).mockResolvedValue({ ok: true, data: fakeIntake({ id: "i9", medicationId: "m4", scheduledTime: "12:00" }) });
    const user = userEvent.setup();
    setup([asNeeded]);

    await user.click(screen.getByRole("button", { name: "Enregistrer une prise maintenant : Secours fictif" }));
    expect(vi.mocked(recordIntake).mock.calls[0][0]).toMatchObject({ medicationId: "m4", status: "taken" });
    expect(within(region(/Prises du jour/)).getByText(/prise\(s\) à 12:00/)).toBeTruthy();
  });
});
