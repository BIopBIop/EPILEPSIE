// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/account/actions", () => ({ deleteMyAccount: vi.fn() }));

import { deleteMyAccount } from "@/features/account/actions";
import DeleteAccountForm from "@/features/account/DeleteAccountForm";

const remove = vi.mocked(deleteMyAccount);
const confirmButton = () => screen.getByRole("button", { name: "Supprimer définitivement" });

beforeEach(() => {
  vi.clearAllMocks();
  remove.mockResolvedValue({ ok: false, error: "Mot de passe incorrect." });
});
afterEach(cleanup);

describe("DeleteAccountForm", () => {
  it("demande une confirmation : rien n'est supprimé au premier clic", async () => {
    const user = userEvent.setup();
    render(<DeleteAccountForm />);

    await user.click(screen.getByRole("button", { name: "Supprimer mon compte" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect((confirmButton() as HTMLButtonElement).disabled).toBe(true); // mot de passe requis
    expect(remove).not.toHaveBeenCalled();
  });

  it("annuler ferme la fenêtre sans supprimer", async () => {
    const user = userEvent.setup();
    render(<DeleteAccountForm />);

    await user.click(screen.getByRole("button", { name: "Supprimer mon compte" }));
    await user.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });

  it("affiche l'erreur quand le mot de passe est refusé", async () => {
    const user = userEvent.setup();
    render(<DeleteAccountForm />);

    await user.click(screen.getByRole("button", { name: "Supprimer mon compte" }));
    await user.type(screen.getByLabelText(/mot de passe/i), "faux-mdp");
    await user.click(confirmButton());

    expect(remove).toHaveBeenCalledWith("faux-mdp");
    expect(screen.getByRole("alert").textContent).toBe("Mot de passe incorrect.");
  });
});
