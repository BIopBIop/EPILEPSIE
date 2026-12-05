// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/account/actions", () => ({ addMyEmail: vi.fn() }));

import { addMyEmail } from "@/features/account/actions";
import AddEmailForm from "@/features/account/AddEmailForm";

const add = vi.mocked(addMyEmail);
const input = () => screen.getByLabelText("Adresse e-mail à ajouter");
const submit = () => screen.getByRole("button", { name: "Envoyer le lien de confirmation" });

beforeEach(() => {
  vi.clearAllMocks();
  add.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe("AddEmailForm", () => {
  it("désactive l'envoi tant que le champ est vide", () => {
    render(<AddEmailForm />);
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });

  it("envoie l'adresse nettoyée et explique qu'il faut cliquer sur le lien", async () => {
    const user = userEvent.setup();
    render(<AddEmailForm />);

    await user.type(input(), "  Camille@Exemple.fr ");
    await user.click(submit());

    expect(add).toHaveBeenCalledWith({ email: "camille@exemple.fr" });
    expect(screen.getByRole("status").textContent).toMatch(/lien de confirmation vient d'y être envoyé/);
    expect((input() as HTMLInputElement).value).toBe("");
  });

  it("refuse une adresse invalide sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<AddEmailForm />);

    await user.type(input(), "pas-une-adresse");
    await user.click(submit());

    expect(screen.getByRole("alert").textContent).toBe("Adresse email invalide.");
    expect(add).not.toHaveBeenCalled();
  });

  it("affiche l'erreur renvoyée par le serveur", async () => {
    const user = userEvent.setup();
    add.mockResolvedValue({ ok: false, error: "Trop de demandes. Réessaie dans une heure." });
    render(<AddEmailForm />);

    await user.type(input(), "camille@exemple.fr");
    await user.click(submit());

    expect((await screen.findByRole("alert")).textContent).toBe("Trop de demandes. Réessaie dans une heure.");
    expect(screen.queryByRole("status")).toBeNull();
  });
});
