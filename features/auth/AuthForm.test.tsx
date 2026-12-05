// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/features/auth/auth-client", () => ({
  authClient: {
    signIn: { email: vi.fn(), username: vi.fn() },
    signUp: { email: vi.fn() },
    isUsernameAvailable: vi.fn(),
  },
}));

import AuthForm from "@/features/auth/AuthForm";
import { authClient } from "@/features/auth/auth-client";

const signIn = vi.mocked(authClient.signIn.email);
const signInUsername = vi.mocked(authClient.signIn.username);
const signUp = vi.mocked(authClient.signUp.email);
const isUsernameAvailable = vi.mocked(authClient.isUsernameAvailable);
const assign = vi.fn();

async function fillSignIn(user: ReturnType<typeof userEvent.setup>, identifier = "camille@test.fr") {
  await user.type(screen.getByLabelText("Identifiant ou email"), identifier);
  await user.type(screen.getByLabelText(/Mot de passe/), "motdepasse123");
}

beforeEach(() => {
  vi.clearAllMocks();
  isUsernameAvailable.mockResolvedValue({ data: { available: true }, error: null } as never);
  vi.stubGlobal("location", { ...window.location, assign });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AuthForm — connexion", () => {
  it("un seul champ « Identifiant ou email », pas de prénom", () => {
    render(<AuthForm mode="signin" />);
    expect(screen.getByRole("heading", { name: "Se connecter" })).toBeTruthy();
    expect(screen.getByLabelText("Identifiant ou email")).toBeTruthy();
    expect(screen.queryByLabelText("Prénom")).toBeNull();
  });

  it("avec un « @ » : appelle signIn.email", async () => {
    const user = userEvent.setup();
    signIn.mockResolvedValue({ error: null } as never);
    render(<AuthForm mode="signin" />);

    await fillSignIn(user);
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(signIn).toHaveBeenCalledWith({
      email: "camille@test.fr",
      password: "motdepasse123",
      callbackURL: "/calendrier",
    });
    expect(signInUsername).not.toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith("/calendrier");
  });

  it("sans « @ » : appelle signIn.username", async () => {
    const user = userEvent.setup();
    signInUsername.mockResolvedValue({ error: null } as never);
    render(<AuthForm mode="signin" />);

    await fillSignIn(user, "camille_42");
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(signInUsername).toHaveBeenCalledWith({ username: "camille_42", password: "motdepasse123" });
    expect(signIn).not.toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith("/calendrier");
  });

  it("identifiant refusé : message générique en français", async () => {
    const user = userEvent.setup();
    signInUsername.mockResolvedValue({
      error: { status: 401, code: "INVALID_USERNAME_OR_PASSWORD", message: "Invalid username or password" },
    } as never);
    render(<AuthForm mode="signin" />);

    await fillSignIn(user, "camille_42");
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Identifiant ou mot de passe incorrect.");
    expect(assign).not.toHaveBeenCalled();
  });

  it("affiche le message d'erreur renvoyé par Better Auth", async () => {
    const user = userEvent.setup();
    signIn.mockResolvedValue({ error: { message: "Identifiants invalides" } } as never);
    render(<AuthForm mode="signin" />);

    await fillSignIn(user);
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Identifiants invalides");
  });

  it("désactive le bouton pendant la requête", async () => {
    const user = userEvent.setup();
    signIn.mockReturnValue(new Promise(() => {}) as never);
    render(<AuthForm mode="signin" />);

    await fillSignIn(user);
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    const button = await screen.findByRole("button", { name: "Patiente…" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("AuthForm — inscription avec un identifiant", () => {
  it("est le choix par défaut et affiche l'avertissement de récupération", () => {
    render(<AuthForm mode="signup" />);
    expect((screen.getByLabelText("Avec un identifiant") as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByLabelText("Email")).toBeNull();
    expect(screen.getByText(/tu ne pourras pas récupérer ton compte/)).toBeTruthy();
  });

  it("crée le compte sans email puis ouvre la session", async () => {
    const user = userEvent.setup();
    signUp.mockResolvedValue({ error: null } as never);
    signInUsername.mockResolvedValue({ error: null } as never);
    render(<AuthForm mode="signup" />);

    await user.type(screen.getByLabelText("Identifiant"), "camille_42");
    await user.type(screen.getByLabelText(/Mot de passe/), "motdepasse123");
    await user.click(screen.getByRole("button", { name: "S'inscrire" }));

    expect(signUp).toHaveBeenCalledWith({
      name: "camille_42",
      email: "",
      username: "camille_42",
      password: "motdepasse123",
    });
    expect(signInUsername).toHaveBeenCalledWith({ username: "camille_42", password: "motdepasse123" });
    expect(assign).toHaveBeenCalledWith("/calendrier");
  });

  it("identifiant déjà pris : message clair, pas de connexion", async () => {
    const user = userEvent.setup();
    signUp.mockResolvedValue({
      error: { status: 400, code: "USERNAME_IS_ALREADY_TAKEN", message: "Username is already taken. Please try another." },
    } as never);
    render(<AuthForm mode="signup" />);

    await user.type(screen.getByLabelText("Identifiant"), "camille_42");
    await user.type(screen.getByLabelText(/Mot de passe/), "motdepasse123");
    await user.click(screen.getByRole("button", { name: "S'inscrire" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Cet identifiant est déjà pris. Choisis-en un autre.");
    expect(signInUsername).not.toHaveBeenCalled();
  });

  it("vérifie en direct si l'identifiant est libre", async () => {
    const user = userEvent.setup();
    isUsernameAvailable.mockResolvedValue({ data: { available: false }, error: null } as never);
    render(<AuthForm mode="signup" />);

    await user.type(screen.getByLabelText("Identifiant"), "camille");

    expect(await screen.findByText("Cet identifiant est déjà pris. Choisis-en un autre.", {}, { timeout: 2000 })).toBeTruthy();
    expect(isUsernameAvailable).toHaveBeenCalledWith({ username: "camille" });
  });

  it("identifiant invalide : refusé sans appel réseau", async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="signup" />);

    await user.type(screen.getByLabelText("Identifiant"), "admin");
    await user.type(screen.getByLabelText(/Mot de passe/), "motdepasse123");
    await user.click(screen.getByRole("button", { name: "S'inscrire" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/réservé/);
    expect(signUp).not.toHaveBeenCalled();
    expect(isUsernameAvailable).not.toHaveBeenCalled();
  });
});

describe("AuthForm — inscription avec un email", () => {
  it("demande le prénom et l'email, puis appelle signUp", async () => {
    const user = userEvent.setup();
    signUp.mockResolvedValue({ error: null } as never);
    render(<AuthForm mode="signup" />);

    await user.click(screen.getByLabelText("Avec un email"));
    expect(screen.queryByText(/tu ne pourras pas récupérer ton compte/)).toBeNull();
    await user.type(screen.getByLabelText("Prénom"), "Camille");
    await user.type(screen.getByLabelText("Email"), "camille@test.fr");
    await user.type(screen.getByLabelText(/Mot de passe/), "motdepasse123");
    await user.click(screen.getByRole("button", { name: "S'inscrire" }));

    expect(signUp).toHaveBeenCalledWith({
      name: "Camille",
      email: "camille@test.fr",
      password: "motdepasse123",
      callbackURL: "/calendrier",
    });
    expect(signIn).not.toHaveBeenCalled();
    expect((await screen.findByRole("status")).textContent).toMatch(/Vérifie ta boîte mail/);
  });
});
