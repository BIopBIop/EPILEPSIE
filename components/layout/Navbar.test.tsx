// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/features/auth/auth-client", () => ({
  authClient: { useSession: vi.fn(), signOut: vi.fn() },
}));

vi.mock("@/components/layout/UserMenu", () => ({
  default: () => (
    <button aria-label="Menu de mon compte">
      {/* Simple maquette de test : next/image n'apporte rien ici. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/utilisateur-connecte.svg"
        alt="Utilisateur connecté"
        width={28}
        height={28}
      />
    </button>
  ),
}));

import Navbar from "@/components/layout/Navbar";
import { authClient } from "@/features/auth/auth-client";

const useSession = vi.mocked(authClient.useSession);

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("Navbar", () => {
  it("connecté : affiche le menu utilisateur à la place de l'image statique", () => {
    useSession.mockReturnValue({
      data: { user: { name: "Alice" } },
      isPending: false,
    } as never);

    render(<Navbar />);

    expect(
      screen.getByRole("button", { name: "Menu de mon compte" })
    ).toBeTruthy();

    expect(
      screen.getByRole("img", { name: "Utilisateur connecté" })
    ).toBeTruthy();

    expect(screen.queryByText(/Bonjour/)).toBeNull();
    // La déconnexion est dans le menu utilisateur ; la barre propose le calendrier
    expect(screen.queryByRole("button", { name: "Déconnexion" })).toBeNull();
    expect(screen.getAllByRole("link", { name: "Mon calendrier" })[0].getAttribute("href")).toBe("/calendrier");
    expect(screen.queryByRole("link", { name: "Connexion" })).toBeNull();
  });

  it("connecté : pas de lien direct vers le compte, accessible seulement par le menu utilisateur", () => {
    useSession.mockReturnValue({ data: { user: { name: "Alice" } }, isPending: false } as never);

    render(<Navbar />);

    expect(screen.queryByRole("link", { name: "Mon compte" })).toBeNull();
    expect(document.querySelector('a[href="/parametres/compte"]')).toBeNull();
  });

  it("non connecté : comportement inchangé, pas de menu utilisateur", () => {
    useSession.mockReturnValue({ data: null, isPending: false } as never);

    render(<Navbar />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Menu de mon compte" })
    ).toBeNull();

    expect(screen.getByRole("link", { name: "Connexion" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "S'inscrire" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Déconnexion" })).toBeNull();
  });

  it("pendant le chargement : ni image ni liens de connexion", () => {
    useSession.mockReturnValue({ data: null, isPending: true } as never);

    render(<Navbar />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Menu de mon compte" })
    ).toBeNull();

    expect(screen.queryByRole("link", { name: "Connexion" })).toBeNull();
  });
});