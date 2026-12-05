// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/emergency/actions", () => ({ saveEmergencyCard: vi.fn() }));

import EmergencyCardForm from "@/features/emergency/EmergencyCardForm";
import { saveEmergencyCard } from "@/features/emergency/actions";
import { BLANK_EMERGENCY_CARD } from "@/features/emergency/types";
import { ACTION_ERROR_MESSAGES, fail, type ActionErrorCode } from "@/lib/action-result";

const save = vi.mocked(saveEmergencyCard);
const card = { ...BLANK_EMERGENCY_CARD, fullName: "Alex" };

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("EmergencyCardForm", () => {
  it.each(Object.keys(ACTION_ERROR_MESSAGES) as ActionErrorCode[])(
    "affiche le message du code %s renvoyé par le serveur",
    async (code) => {
      const user = userEvent.setup();
      save.mockResolvedValue(fail(code));
      render(<EmergencyCardForm initial={card} />);

      await user.click(screen.getByRole("button", { name: "Enregistrer" }));

      expect((await screen.findByRole("alert")).textContent).toBe(ACTION_ERROR_MESSAGES[code]);
      expect((screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement).disabled).toBe(false);
    },
  );

  it("refuse un téléphone invalide avec le schéma partagé, sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<EmergencyCardForm initial={{ ...card, neurologistPhone: "abc" }} />);

    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Téléphone du neurologue : numéro invalide.");
    expect(save).not.toHaveBeenCalled();
  });

  it("affiche un message générique si l'action ne répond pas", async () => {
    const user = userEvent.setup();
    save.mockRejectedValue(new Error("réseau"));
    render(<EmergencyCardForm initial={card} />);

    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Impossible d'enregistrer la fiche. Réessaie.");
  });
});
