// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/account/actions", () => ({ changeMyPassword: vi.fn() }));

import { changeMyPassword } from "@/features/account/actions";
import ChangePasswordForm from "@/features/account/ChangePasswordForm";

const change = vi.mocked(changeMyPassword);

beforeEach(() => {
  vi.clearAllMocks();
  change.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

async function fill(current: string, next: string, confirm: string) {
  const user = userEvent.setup();
  if (current) await user.type(screen.getByLabelText("Mot de passe actuel"), current);
  if (next) await user.type(screen.getByLabelText("Nouveau mot de passe"), next);
  if (confirm) await user.type(screen.getByLabelText("Confirmer le nouveau mot de passe"), confirm);
  await user.click(screen.getByRole("button", { name: "Changer le mot de passe" }));
}

describe("ChangePasswordForm", () => {
  it("associe chaque champ à son libellé et indique la longueur minimale", () => {
    render(<ChangePasswordForm />);
    const next = screen.getByLabelText("Nouveau mot de passe");
    expect(next.getAttribute("autocomplete")).toBe("new-password");
    expect(document.getElementById(next.getAttribute("aria-describedby")!)?.textContent).toBe(
      "Au moins 8 caractères.",
    );
  });

  it("change le mot de passe, vide les champs et confirme", async () => {
    render(<ChangePasswordForm />);
    await fill("ancien-mdp-123", "nouveau-mdp-456", "nouveau-mdp-456");

    expect(change).toHaveBeenCalledWith({ currentPassword: "ancien-mdp-123", newPassword: "nouveau-mdp-456" });
    expect(screen.getByRole("status").textContent).toContain("Mot de passe modifié.");
    expect((screen.getByLabelText("Mot de passe actuel") as HTMLInputElement).value).toBe("");
  });

  it("refuse une confirmation différente sans appeler le serveur", async () => {
    render(<ChangePasswordForm />);
    await fill("ancien-mdp-123", "nouveau-mdp-456", "autre-mdp-789");

    expect(screen.getByRole("alert").textContent).toBe(
      "La confirmation ne correspond pas au nouveau mot de passe.",
    );
    expect(change).not.toHaveBeenCalled();
  });

  it("refuse un nouveau mot de passe trop court", async () => {
    render(<ChangePasswordForm />);
    await fill("ancien-mdp-123", "court", "court");

    expect(screen.getByRole("alert").textContent).toContain("au moins 8 caractères");
    expect(change).not.toHaveBeenCalled();
  });

  it("affiche l'erreur du serveur et conserve la saisie", async () => {
    change.mockResolvedValue({ ok: false, error: "Mot de passe actuel incorrect." });
    render(<ChangePasswordForm />);
    await fill("faux-mdp-000", "nouveau-mdp-456", "nouveau-mdp-456");

    expect(screen.getByRole("alert").textContent).toBe("Mot de passe actuel incorrect.");
    expect((screen.getByLabelText("Nouveau mot de passe") as HTMLInputElement).value).toBe("nouveau-mdp-456");
  });
});
