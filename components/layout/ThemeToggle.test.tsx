// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from "@/lib/theme/config";

const html = () => document.documentElement;

beforeEach(() => {
  window.localStorage.clear();
  html().setAttribute(THEME_ATTRIBUTE, "light");
});
afterEach(cleanup);

describe("ThemeToggle", () => {
  it("est un bouton à bascule non enfoncé en thème clair", () => {
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Thème sombre" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("active puis désactive le thème sombre sans rechargement et mémorise le choix", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Thème sombre" });

    await user.click(button);
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(button.getAttribute("aria-pressed")).toBe("true");

    await user.click(button);
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("affiche l'état du thème déjà appliqué par le script anti-flash", () => {
    html().setAttribute(THEME_ATTRIBUTE, "dark");
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Thème sombre" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("garde plusieurs sélecteurs de la page synchronisés", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ThemeToggle />
        <ThemeToggle showLabel />
      </>,
    );
    const [iconOnly, labelled] = screen.getAllByRole("button", { name: "Thème sombre" });
    await user.click(iconOnly);
    expect(labelled.getAttribute("aria-pressed")).toBe("true");
    // Libellé visible dans la gestion du compte, libellé accessible seul dans la barre
    expect(labelled.textContent).toBe("Thème sombre");
    expect(iconOnly.textContent).toBe("");
  });

  it("est traduit en anglais", () => {
    render(
      <I18nProvider locale="en">
        <ThemeToggle />
      </I18nProvider>,
    );
    expect(screen.getByRole("button", { name: "Dark theme" })).toBeTruthy();
  });
});
