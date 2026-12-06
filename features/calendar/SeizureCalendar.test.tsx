// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/calendar/actions", () => ({
  addSeizure: vi.fn(),
  deleteSeizure: vi.fn(),
  updateSeizure: vi.fn(),
}));
vi.mock("@/features/calendar/export-pdf", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/calendar/export-pdf")>()),
  exportSeizuresPdf: vi.fn(),
}));

import SeizureCalendar from "@/features/calendar/SeizureCalendar";
import { addSeizure, deleteSeizure, updateSeizure } from "@/features/calendar/actions";
import { exportSeizuresPdf } from "@/features/calendar/export-pdf";
import { fakeSeizure } from "@/features/calendar/fixtures";
import { fail, ACTION_ERROR_MESSAGES, type ActionErrorCode } from "@/lib/action-result";
import { currentTimeZone } from "@/lib/time-zone";

const crise = fakeSeizure({
  id: "s1",
  date: "2026-11-10",
  time: "09:15",
  type: "ABSENCE",
  durationSeconds: 20,
  triggers: ["STRESS"],
});

// Bouton d'un jour du mois affiché (le numéro est le premier <span> du bouton ; les jours
// des mois voisins sont des <div> non cliquables)
const day = (n: number) => screen.getByText(String(n), { selector: "[data-calendar-grid] button > span:first-child" });

// Jours du mois précédent affichés avant le 1er du mois
function emptyCells() {
  return document.querySelectorAll('[data-calendar-grid] [data-outside="before"]').length;
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("navigation", () => {
  it("passe de décembre à janvier de l'année suivante", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="personal" initialYear={2026} initialMonth={11} />);
    expect(screen.getByRole("heading", { name: "Décembre 2026" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Mois suivant" }));
    expect(screen.getByRole("heading", { name: "Janvier 2027" })).toBeTruthy();
  });

  it("passe de janvier à décembre de l'année précédente", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="personal" initialYear={2026} initialMonth={0} />);

    await user.click(screen.getByRole("button", { name: "Mois précédent" }));
    expect(screen.getByRole("heading", { name: "Décembre 2025" })).toBeTruthy();
  });

  it("place le 1er du mois sur le bon jour de la semaine (lundi = 0)", async () => {
    const user = userEvent.setup();
    // Le 1er novembre 2026 est un dimanche, le 1er décembre un mardi
    render(<SeizureCalendar mode="personal" initialYear={2026} initialMonth={10} />);
    expect(emptyCells()).toBe(6);

    await user.click(screen.getByRole("button", { name: "Mois suivant" }));
    expect(emptyCells()).toBe(1);
  });
});

describe("compteur mensuel", () => {
  it("compte les crises de démonstration de novembre", () => {
    render(<SeizureCalendar mode="demo" initialYear={2026} initialMonth={10} />);
    expect(screen.getByText("10 crises ce mois-ci")).toBeTruthy();
  });

  it("démo : s'ouvre sur décembre 2026 avec le 9 sélectionné", () => {
    render(<SeizureCalendar mode="demo" />);
    expect(screen.getByRole("heading", { name: "Décembre 2026" })).toBeTruthy();
    expect(screen.getByText("4 crises ce mois-ci")).toBeTruthy();
    expect(day(9).closest("button")!.getAttribute("aria-pressed")).toBe("true");
    // Le rendez-vous fictif du 15 est décrit dans le nom du jour (pas par la couleur seule)
    expect(day(15).closest("button")!.getAttribute("aria-label")).toMatch(/1 rendez-vous/);
  });

  it("met « crise » au singulier pour une seule crise", () => {
    render(
      <SeizureCalendar mode="personal" initialSeizures={[crise]} initialYear={2026} initialMonth={10} />,
    );
    expect(screen.getByText("1 crise ce mois-ci")).toBeTruthy();
  });

  it("met « crise » au singulier pour zéro crise", () => {
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);
    expect(screen.getByText("0 crise ce mois-ci")).toBeTruthy();
  });
});

describe("ajout d'une crise", () => {
  it("en mode démo : ajoute en mémoire sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="demo" />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(screen.getByText("Absence à 12:00")).toBeTruthy();
    expect(screen.getByText(/Non précisée/)).toBeTruthy();
    expect(addSeizure).not.toHaveBeenCalled();
  });

  it("en mode personnel : appelle addSeizure puis affiche la crise créée", async () => {
    const user = userEvent.setup();
    vi.mocked(addSeizure).mockResolvedValue({
      ok: true,
      data: fakeSeizure({ id: "n1", date: "2026-11-01", durationSeconds: null, triggers: [] }),
    });
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    // Codes stables et fuseau du navigateur : aucun libellé ni texte de durée envoyé
    expect(addSeizure).toHaveBeenCalledWith({
      date: "2026-11-01",
      time: "12:00",
      timeZone: currentTimeZone(),
      type: "ABSENCE",
      durationSeconds: null,
      triggers: [],
      notes: "",
    });
    expect(await screen.findByText("Absence à 12:00")).toBeTruthy();
    expect(screen.getByText("Durée : Non précisée · Déclencheurs : Aucun identifié")).toBeTruthy();
  });

  it("envoie les déclencheurs cochés et les notes, puis les affiche", async () => {
    const user = userEvent.setup();
    vi.mocked(addSeizure).mockResolvedValue({
      ok: true,
      data: fakeSeizure({
        id: "n1",
        date: "2026-11-01",
        type: "FOCAL",
        durationSeconds: null,
        triggers: ["FATIGUE", "STRESS"],
        notes: "Note fictive",
      }),
    });
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.selectOptions(screen.getByLabelText("Type de crise"), "Crise focale");
    await user.click(screen.getByLabelText("Stress"));
    await user.click(screen.getByLabelText("Fatigue"));
    await user.type(screen.getByLabelText("Notes (facultatives)"), "Note fictive");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(addSeizure).toHaveBeenCalledWith(
      expect.objectContaining({ type: "FOCAL", triggers: ["STRESS", "FATIGUE"], notes: "Note fictive" }),
    );
    expect(await screen.findByText("Crise focale à 12:00")).toBeTruthy();
    expect(screen.getByText(/Déclencheurs : Fatigue, Stress/)).toBeTruthy();
    expect(screen.getByText("Notes : Note fictive")).toBeTruthy();
  });

  it("décocher un déclencheur le retire", async () => {
    const user = userEvent.setup();
    vi.mocked(addSeizure).mockResolvedValue({ ok: false, error: { code: "internal", message: "x" } });
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.click(screen.getByLabelText("Stress"));
    await user.click(screen.getByLabelText("Stress"));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(addSeizure).toHaveBeenCalledWith(expect.objectContaining({ triggers: [] }));
  });

  it("limite les notes à 500 caractères dans le formulaire", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    const notes = screen.getByLabelText("Notes (facultatives)") as HTMLTextAreaElement;
    expect(notes.maxLength).toBe(500);
  });

  it("envoie la durée en secondes : 1 min 30 s -> 90", async () => {
    const user = userEvent.setup();
    vi.mocked(addSeizure).mockResolvedValue({ ok: false, error: { code: "internal", message: "x" } });
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.type(screen.getByLabelText("Minutes"), "1");
    await user.type(screen.getByLabelText("Secondes"), "30");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(addSeizure).toHaveBeenCalledWith(expect.objectContaining({ durationSeconds: 90 }));
  });

  it("n'accepte aucune lettre dans les champs de durée", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="demo" initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    const minutes = screen.getByLabelText("Minutes") as HTMLInputElement;
    const seconds = screen.getByLabelText("Secondes") as HTMLInputElement;
    await user.type(minutes, "1a,5min");
    await user.type(seconds, "30 seccc");

    expect(minutes.value).toBe("15");
    expect(seconds.value).toBe("30");
  });

  it("refuse plus de 59 secondes sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.type(screen.getByLabelText("Secondes"), "75");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByText("Durée : les secondes vont de 0 à 59")).toBeTruthy();
    expect(addSeizure).not.toHaveBeenCalled();
  });

  it.each(Object.keys(ACTION_ERROR_MESSAGES) as ActionErrorCode[])(
    "affiche le message du code %s renvoyé par le serveur et garde le formulaire",
    async (code) => {
      const user = userEvent.setup();
      vi.mocked(addSeizure).mockResolvedValue(fail(code));
      render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

      await user.click(day(1));
      await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
      await user.click(screen.getByRole("button", { name: "Enregistrer" }));

      expect((await screen.findByRole("alert")).textContent).toBe(ACTION_ERROR_MESSAGES[code]);
      expect(screen.queryByText("Absence à 12:00")).toBeNull();
      expect(screen.getByRole("button", { name: "Enregistrer" })).toBeTruthy();
    },
  );

  it("affiche le message précis du serveur quand le plafond est atteint", async () => {
    const user = userEvent.setup();
    vi.mocked(addSeizure).mockResolvedValue(fail("limit_reached", "Limite de 10 000 crises atteinte."));
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Limite de 10 000 crises atteinte.");
  });

  it("refuse une date trop lointaine avec le schéma partagé, sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2999} initialMonth={0} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Date trop éloignée dans le futur");
    expect(addSeizure).not.toHaveBeenCalled();
  });

  it("affiche une erreur quand l'enregistrement échoue", async () => {
    const user = userEvent.setup();
    vi.mocked(addSeizure).mockRejectedValue(new Error("échec"));
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(day(1));
    await user.click(screen.getByRole("button", { name: "+ Noter une crise" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Impossible d'enregistrer la crise. Réessaie.");
    expect(screen.queryByText("Absence à 12:00")).toBeNull();
  });
});

describe("suppression d'une crise", () => {
  const renderWithCrise = () =>
    render(
      <SeizureCalendar mode="personal" initialSeizures={[crise]} initialYear={2026} initialMonth={10} />,
    );

  // Ouvre la fenêtre de confirmation et renvoie des requêtes limitées à cette fenêtre
  async function openDeleteDialog(user: ReturnType<typeof userEvent.setup>) {
    await user.click(day(10));
    await user.click(screen.getByRole("button", { name: "Supprimer cette crise" }));
    return within(screen.getByRole("dialog"));
  }

  it("demande confirmation sans supprimer tant qu'on n'a pas validé", async () => {
    const user = userEvent.setup();
    renderWithCrise();

    const dialog = await openDeleteDialog(user);

    expect(dialog.getByText("Supprimer cette crise ?")).toBeTruthy();
    expect(dialog.getByText(/Absence du 10\/11\/2026 à 09:15/)).toBeTruthy();
    expect(deleteSeizure).not.toHaveBeenCalled();
  });

  it("ne supprime rien si on clique sur Annuler", async () => {
    const user = userEvent.setup();
    renderWithCrise();

    const dialog = await openDeleteDialog(user);
    await user.click(dialog.getByRole("button", { name: "Annuler" }));

    expect(deleteSeizure).not.toHaveBeenCalled();
    expect(screen.queryByText(/Cette action est définitive/)).toBeNull();
    expect(screen.getByText("Absence à 09:15")).toBeTruthy();
  });

  it("ne supprime rien si on ferme la fenêtre avec la croix", async () => {
    const user = userEvent.setup();
    renderWithCrise();

    const dialog = await openDeleteDialog(user);
    await user.click(dialog.getByRole("button", { name: "Annuler la suppression" }));

    expect(deleteSeizure).not.toHaveBeenCalled();
    expect(screen.queryByText(/Cette action est définitive/)).toBeNull();
    expect(screen.getByText("Absence à 09:15")).toBeTruthy();
  });

  it("supprime la crise une fois la suppression confirmée", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteSeizure).mockResolvedValue({ ok: true, data: null });
    renderWithCrise();

    const dialog = await openDeleteDialog(user);
    await user.click(dialog.getByRole("button", { name: "Supprimer" }));

    expect(deleteSeizure).toHaveBeenCalledWith("s1");
    await waitFor(() => expect(screen.queryByText("Absence à 09:15")).toBeNull());
    expect(screen.getByText("Aucune crise notée ce jour-là.")).toBeTruthy();
    expect(screen.queryByText(/Cette action est définitive/)).toBeNull();
  });

  it("garde la crise, ferme la fenêtre et affiche une erreur si la suppression échoue", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteSeizure).mockRejectedValue(new Error("échec"));
    renderWithCrise();

    const dialog = await openDeleteDialog(user);
    await user.click(dialog.getByRole("button", { name: "Supprimer" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Impossible de supprimer la crise. Réessaie.",
    );
    expect(screen.getByText("Absence à 09:15")).toBeTruthy();
    expect(screen.queryByText(/Cette action est définitive/)).toBeNull();
  });

  it("garde la crise et affiche le message du serveur quand elle est introuvable", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteSeizure).mockResolvedValue(fail("not_found", "Cette crise est introuvable. Recharge la page."));
    renderWithCrise();

    const dialog = await openDeleteDialog(user);
    await user.click(dialog.getByRole("button", { name: "Supprimer" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Cette crise est introuvable. Recharge la page.",
    );
    expect(screen.getByText("Absence à 09:15")).toBeTruthy();
    expect(screen.queryByText(/Cette action est définitive/)).toBeNull();
  });

  it("en mode démo : supprime en mémoire sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="demo" initialYear={2026} initialMonth={10} />);
    expect(screen.getByText("10 crises ce mois-ci")).toBeTruthy();

    // Le 3 novembre ne compte qu'une seule crise dans les données de démonstration
    await user.click(day(3));
    await user.click(screen.getByRole("button", { name: "Supprimer cette crise" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Supprimer" }));

    await waitFor(() => expect(screen.getByText("9 crises ce mois-ci")).toBeTruthy());
    expect(deleteSeizure).not.toHaveBeenCalled();
  });
});

describe("export PDF", () => {
  it("affiche un message quand la période est vide, sans générer de PDF", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="personal" initialSeizures={[]} initialYear={2026} initialMonth={10} />);

    await user.click(screen.getByRole("button", { name: "Exporter en PDF" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Aucune crise sur cette période.");
    expect(exportSeizuresPdf).not.toHaveBeenCalled();
  });

  it("exporte toutes les crises avec le nom du patient", async () => {
    const user = userEvent.setup();
    render(
      <SeizureCalendar
        mode="personal"
        initialSeizures={[crise]}
        initialYear={2026}
        initialMonth={10}
        userName="Camille"
      />,
    );

    await user.selectOptions(screen.getByLabelText("Période à exporter"), "all");
    await user.click(screen.getByRole("button", { name: "Exporter en PDF" }));

    await waitFor(() => expect(exportSeizuresPdf).toHaveBeenCalledTimes(1));
    // La langue d'affichage (français par défaut) est transmise au PDF
    expect(exportSeizuresPdf).toHaveBeenCalledWith({
      seizures: [crise],
      userName: "Camille",
      periodLabel: "Toutes les crises",
      i18n: expect.objectContaining({ locale: "fr" }),
    });
  });

  it("exporte uniquement le mois affiché", async () => {
    const user = userEvent.setup();
    const octobre = fakeSeizure({ id: "s2", date: "2026-10-05", time: "09:15" });
    render(
      <SeizureCalendar
        mode="personal"
        initialSeizures={[crise, octobre]}
        initialYear={2026}
        initialMonth={10}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Période à exporter"), "month");
    await user.click(screen.getByRole("button", { name: "Exporter en PDF" }));

    await waitFor(() => expect(exportSeizuresPdf).toHaveBeenCalledTimes(1));
    expect(exportSeizuresPdf).toHaveBeenCalledWith({
      seizures: [crise],
      userName: "",
      periodLabel: "Novembre 2026",
      i18n: expect.objectContaining({ locale: "fr" }),
    });
  });
});

describe("modification d'une crise", () => {
  const renderWithCrise = () =>
    render(
      <SeizureCalendar mode="personal" initialSeizures={[crise]} initialYear={2026} initialMonth={10} />,
    );

  async function startEditing(user: ReturnType<typeof userEvent.setup>) {
    await user.click(day(10));
    await user.click(screen.getByRole("button", { name: "Modifier cette crise" }));
  }

  it("pré-remplit le formulaire avec les valeurs de la crise", async () => {
    const user = userEvent.setup();
    renderWithCrise();

    await startEditing(user);

    expect(screen.getByText("Modifier la crise")).toBeTruthy();
    expect((screen.getByLabelText("Heure") as HTMLInputElement).value).toBe("09:15");
    expect((screen.getByLabelText("Type de crise") as HTMLSelectElement).value).toBe("ABSENCE");
    expect((screen.getByLabelText("Minutes") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Secondes") as HTMLInputElement).value).toBe("20");
    expect((screen.getByLabelText("Stress") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Fatigue") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByLabelText("Notes (facultatives)") as HTMLTextAreaElement).value).toBe("");
  });

  it("garde le fuseau d'origine d'une crise saisie ailleurs", async () => {
    const user = userEvent.setup();
    vi.mocked(updateSeizure).mockResolvedValue({ ok: false, error: { code: "internal", message: "x" } });
    // 09:15 à Tokyo le 10 novembre : la crise reste affichée et modifiée à l'heure de Tokyo
    const tokyo = fakeSeizure({ id: "t1", date: "2026-11-10", time: "09:15", timeZone: "Asia/Tokyo" });
    render(<SeizureCalendar mode="personal" initialSeizures={[tokyo]} initialYear={2026} initialMonth={10} />);

    await user.click(day(10));
    expect(screen.getByText("Absence à 09:15")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Modifier cette crise" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(updateSeizure).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ date: "2026-11-10", time: "09:15", timeZone: "Asia/Tokyo" }),
    );
  });

  it("en mode personnel : appelle updateSeizure et affiche les nouvelles valeurs", async () => {
    const user = userEvent.setup();
    vi.mocked(updateSeizure).mockResolvedValue({
      ok: true,
      data: { ...crise, durationSeconds: 105 },
    });
    renderWithCrise();

    await startEditing(user);
    await user.type(screen.getByLabelText("Minutes"), "1");
    const seconds = screen.getByLabelText("Secondes");
    await user.clear(seconds);
    await user.type(seconds, "45");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(updateSeizure).toHaveBeenCalledWith("s1", {
      date: "2026-11-10",
      time: "09:15",
      timeZone: "Europe/Paris",
      type: "ABSENCE",
      durationSeconds: 105,
      triggers: ["STRESS"],
      notes: "",
    });
    expect(await screen.findByText(/Durée : 1 min 45 s/)).toBeTruthy();
    expect(addSeizure).not.toHaveBeenCalled();
    expect(screen.queryByText("Modifier la crise")).toBeNull();
  });

  it("en mode démo : modifie en mémoire sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<SeizureCalendar mode="demo" initialYear={2026} initialMonth={10} />);

    // Le 3 novembre : une seule crise « Absence » à 08:20
    await user.click(day(3));
    await user.click(screen.getByRole("button", { name: "Modifier cette crise" }));
    await user.selectOptions(screen.getByLabelText("Type de crise"), "Myoclonie");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByText("Myoclonie à 08:20")).toBeTruthy();
    expect(updateSeizure).not.toHaveBeenCalled();
  });

  it("garde le formulaire ouvert et affiche une erreur si la modification échoue", async () => {
    const user = userEvent.setup();
    vi.mocked(updateSeizure).mockRejectedValue(new Error("échec"));
    renderWithCrise();

    await startEditing(user);
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Impossible d'enregistrer la crise. Réessaie.",
    );
    expect(screen.getByText("Modifier la crise")).toBeTruthy();
  });

  it("referme le formulaire sans rien enregistrer avec Annuler", async () => {
    const user = userEvent.setup();
    renderWithCrise();

    await startEditing(user);
    await user.click(screen.getByRole("button", { name: "Annuler" }));

    expect(updateSeizure).not.toHaveBeenCalled();
    expect(screen.queryByText("Modifier la crise")).toBeNull();
    expect(screen.getByRole("button", { name: "+ Noter une crise" })).toBeTruthy();
  });
});