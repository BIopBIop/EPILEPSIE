// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

afterEach(cleanup);

function renderDialog(props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const handlers = { onClose: vi.fn(), onConfirm: vi.fn() };
  render(
    <ConfirmDialog open title="Supprimer ce rendez-vous ?" {...handlers} {...props}>
      Cette action est définitive.
    </ConfirmDialog>,
  );
  return handlers;
}

describe("ConfirmDialog", () => {
  it("affiche le titre, le texte et place le focus sur Annuler", () => {
    renderDialog();
    const dialog = screen.getByRole("dialog", { name: "Supprimer ce rendez-vous ?" });
    expect(within(dialog).getByText("Cette action est définitive.")).toBeTruthy();
    expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Annuler" }));
  });

  it("Annuler ferme sans confirmer, Supprimer confirme", async () => {
    const user = userEvent.setup();
    const { onClose, onConfirm } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Supprimer" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("pendant l'action : bouton désactivé avec le libellé d'attente ; affiche l'erreur", () => {
    renderDialog({ pending: true, error: "Impossible de supprimer." });
    const button = screen.getByRole("button", { name: "Suppression…" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("Impossible de supprimer.");
  });
});
