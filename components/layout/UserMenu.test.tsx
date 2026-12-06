// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
  }: {
    href: string;
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault(); // pas de navigation réelle dans jsdom
        onClick?.();
      }}
    >
      {children}
    </a>
  ),
}));

import UserMenu from "@/components/layout/UserMenu";

afterEach(cleanup);

const trigger = () => screen.getByRole("button", { name: "Menu de mon compte" });

const LINKS: [string, string][] = [
  ["Calendrier des crises", "/calendrier"],
  ["Rendez-vous médicaux", "/rendez-vous"],
  ["Mes traitements", "/mes-traitements"],
  ["Statistiques", "/statistiques"],
  ["Fiche d'urgence", "/urgence"],
  ["Articles et informations", "/articles"],
  ["Gestion du compte", "/parametres/compte"],
];

describe("UserMenu", () => {
  it("est fermé par défaut : aria-expanded=false et liens masqués", () => {
    render(<UserMenu />);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("garde l'image de l'utilisateur dans le bouton", () => {
    render(<UserMenu />);
    expect(trigger().querySelector("img")?.getAttribute("alt")).toBe("Utilisateur connecté");
  });

  it("s'ouvre au clic et relie le bouton au panneau (aria-controls)", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(trigger());

    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    const panelId = trigger().getAttribute("aria-controls")!;
    expect(document.getElementById(panelId)?.hasAttribute("hidden")).toBe(false);
  });

  it.each(LINKS)("propose le lien « %s » vers %s", async (label, href) => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(trigger());

    expect(screen.getByRole("link", { name: label }).getAttribute("href")).toBe(href);
  });

  it("se referme au second clic sur l'image", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(trigger());
    await user.click(trigger());

    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("se referme au clic en dehors du menu", async () => {
    const user = userEvent.setup();
    render(
      <>
        <p>Contenu de la page</p>
        <UserMenu />
      </>,
    );

    await user.click(trigger());
    await user.click(screen.getByText("Contenu de la page"));

    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("ne se referme pas au clic à l'intérieur du menu (hors lien)", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(trigger());
    await user.click(screen.getByRole("navigation", { name: "Menu de mon compte" }));

    expect(trigger().getAttribute("aria-expanded")).toBe("true");
  });

  it("se referme au clic sur un lien", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(trigger());
    await user.click(screen.getByRole("link", { name: "Statistiques" }));

    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("clavier : Entrée ouvre, Tab parcourt les liens, Échap ferme et rend le focus au bouton", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.tab();
    expect(document.activeElement).toBe(trigger());

    await user.keyboard("{Enter}");
    expect(trigger().getAttribute("aria-expanded")).toBe("true");

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Calendrier des crises" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Rendez-vous médicaux" }));

    await user.keyboard("{Escape}");
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger());
  });

  it("clavier : le menu se referme quand le focus sort du bouton de déconnexion, dernier élément", async () => {
    const user = userEvent.setup();
    render(
      <>
        <UserMenu />
        <button type="button">Après</button>
      </>,
    );

    await user.click(trigger());
    for (let i = 0; i < LINKS.length; i++) await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Gestion du compte" }));

    // La déconnexion suit les liens, dans le menu
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Déconnexion" }));

    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Après" }));
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });
});