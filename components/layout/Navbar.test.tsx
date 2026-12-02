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

import Navbar from "@/components/layout/Navbar";
import { authClient } from "@/features/auth/auth-client";

const useSession = vi.mocked(authClient.useSession);

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("Navbar", () => {
  it("connecté : affiche l'image à la place de « Bonjour [prénom] »", () => {
    useSession.mockReturnValue({
      data: { user: { name: "Alice" } },
      isPending: false,
    } as never);
    render(<Navbar />);

    expect(screen.getByRole("img", { name: "Utilisateur connecté" })).toBeTruthy();
    expect(screen.queryByText(/Bonjour/)).toBeNull();
    expect(screen.getByRole("button", { name: "Déconnexion" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Connexion" })).toBeNull();
  });

  it("non connecté : comportement inchangé, pas d'image", () => {
    useSession.mockReturnValue({ data: null, isPending: false } as never);
    render(<Navbar />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("link", { name: "Connexion" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "inscrire" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Déconnexion" })).toBeNull();
  });

  it("pendant le chargement de la session : ni image ni liens de connexion", () => {
    useSession.mockReturnValue({ data: null, isPending: true } as never);
    render(<Navbar />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("link", { name: "Connexion" })).toBeNull();
  });
});

// test « connecté »
expect(screen.getByRole("button", { name: "Menu de mon compte" })).toBeTruthy();

// test « non connecté »
expect(screen.queryByRole("button", { name: "Menu de mon compte" })).toBeNull();