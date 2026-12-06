// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DevLoginButton from "@/features/auth/DevLoginButton";

const devLoginMock = vi.fn();
vi.mock("@/features/auth/dev-login", () => ({
  devLogin: () => devLoginMock(),
}));

const assignMock = vi.fn();

describe("DevLoginButton", () => {
  beforeEach(() => {
    devLoginMock.mockReset();
    assignMock.mockReset();
    // jsdom ne permet pas de spy sur location.assign : on remplace location
    vi.stubGlobal("location", { ...window.location, assign: assignMock });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("affiche le bouton de connexion de développement", () => {
    render(<DevLoginButton />);
    expect(
      (screen.getByRole("button", {
        name: /connexion de développement/i,
      }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it("appelle devLogin puis redirige vers /calendrier", async () => {
    devLoginMock.mockResolvedValue({ ok: true, data: null });
    render(<DevLoginButton />);

    await userEvent.click(screen.getByRole("button"));

    await waitFor(() => expect(assignMock).toHaveBeenCalledWith("/calendrier"));
    expect(devLoginMock).toHaveBeenCalledTimes(1);
  });

  it("se désactive et affiche « Connexion… » pendant la connexion", async () => {
    let resolve!: () => void;
    devLoginMock.mockReturnValue(
      new Promise((r) => (resolve = () => r({ ok: true, data: null }))),
    );
    render(<DevLoginButton />);

    await userEvent.click(screen.getByRole("button"));

    const button = screen.getByRole("button", { name: /connexion…/i });
    expect((button as HTMLButtonElement).disabled).toBe(true);

    resolve();
    await waitFor(() => expect(assignMock).toHaveBeenCalled());
  });

  it("affiche la cause renvoyée par devLogin, sans rediriger", async () => {
    devLoginMock.mockResolvedValue({
      ok: false,
      error: {
        code: "internal",
        message: "Base de données injoignable. Démarre-la avec « npm run db:up », puis réessaie.",
      },
    });
    render(<DevLoginButton />);

    await userEvent.click(screen.getByRole("button"));

    expect((await screen.findByRole("alert")).textContent).toContain("npm run db:up");
    expect(screen.getByRole("button").getAttribute("aria-describedby")).toBe("dev-login-message");
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(false);
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("ne redirige pas, se réactive et affiche un message si l'appel échoue", async () => {
    devLoginMock.mockRejectedValue(new Error("réseau"));
    render(<DevLoginButton />);

    await userEvent.click(screen.getByRole("button"));

    await waitFor(() =>
      expect(
        (screen.getByRole("button", {
          name: /connexion de développement/i,
        }) as HTMLButtonElement).disabled,
      ).toBe(false),
    );
    expect(screen.getByRole("alert").textContent).toContain("npm run dev");
    expect(assignMock).not.toHaveBeenCalled();
  });
});
