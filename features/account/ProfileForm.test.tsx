// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/features/account/actions", () => ({ updateMyProfile: vi.fn() }));

import { updateMyProfile } from "@/features/account/actions";
import ProfileForm from "@/features/account/ProfileForm";

const update = vi.mocked(updateMyProfile);
const input = () => screen.getByLabelText("Nom affiché");
const submit = () => screen.getByRole("button", { name: "Enregistrer" });

beforeEach(() => {
  vi.clearAllMocks();
  update.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe("ProfileForm", () => {
  it("pré-remplit le nom et désactive l'envoi tant qu'il n'a pas changé", () => {
    render(<ProfileForm initialName="Alice" />);
    expect((input() as HTMLInputElement).value).toBe("Alice");
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });

  it("enregistre le nouveau nom et affiche une confirmation", async () => {
    const user = userEvent.setup();
    render(<ProfileForm initialName="Alice" />);

    await user.clear(input());
    await user.type(input(), "  Alicia ");
    await user.click(submit());

    expect(update).toHaveBeenCalledWith({ name: "Alicia" });
    expect(screen.getByRole("status").textContent).toContain("Tes informations ont été enregistrées.");
    expect(refresh).toHaveBeenCalled();
  });

  it("affiche l'erreur de validation sans appeler le serveur", async () => {
    const user = userEvent.setup();
    render(<ProfileForm initialName="Alice" />);

    await user.clear(input());
    await user.type(input(), "   ");
    await user.click(submit());

    expect(screen.getByRole("alert").textContent).toBe("Le nom ne peut pas être vide.");
    expect(update).not.toHaveBeenCalled();
  });

  it("affiche l'erreur renvoyée par le serveur", async () => {
    update.mockResolvedValue({ ok: false, error: "Impossible d'enregistrer tes informations. Réessaie." });
    const user = userEvent.setup();
    render(<ProfileForm initialName="Alice" />);

    await user.type(input(), "x");
    await user.click(submit());

    expect(screen.getByRole("alert").textContent).toBe("Impossible d'enregistrer tes informations. Réessaie.");
    expect(screen.queryByRole("status")).toBeNull();
  });
});
