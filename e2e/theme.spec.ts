import { expect, test, type Page } from "@playwright/test";
import { createAccountAndSignIn, openForm, submitSignIn, uniqueEmail } from "./helpers";

// Thème clair et thème sombre (issue #104) : thème clair par défaut, bascule immédiate
// depuis la barre de navigation, choix mémorisé dans le navigateur (rechargement, autres
// pages, déconnexion puis reconnexion) et appliqué avant le premier affichage.

const html = (page: Page) => page.locator("html");
// Bouton de la barre de navigation (la gestion du compte en a un second, dans sa section)
const navToggle = (page: Page) =>
  page.getByRole("navigation").filter({ has: page.getByRole("link", { name: "Accueil" }) }).getByRole("button", { name: "Thème sombre" });
const bodyBackground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const LIGHT_BACKGROUND = "rgb(255, 255, 255)";
// Fond de la page (jetons --canvas de app/globals.css)
const DARK_BACKGROUND = "rgb(19, 18, 27)";

// Erreurs JavaScript et messages d'erreur de la console (dont les erreurs d'hydratation)
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("le thème clair est appliqué par défaut, même si le système est en sombre", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  expect(await bodyBackground(page)).toBe(LIGHT_BACKGROUND);
  await expect(navToggle(page)).toHaveAttribute("aria-pressed", "false");
});

test("la bascule est immédiate, mémorisée et suit la navigation", async ({ page }) => {
  const errors = collectErrors(page);
  await openForm(page, "/");
  const urlBefore = page.url();

  // Activation : aucun rechargement (un marqueur posé sur window survit)
  await page.evaluate(() => Object.assign(window, { __sansRechargement: true }));
  await navToggle(page).click();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await expect(navToggle(page)).toHaveAttribute("aria-pressed", "true");
  expect(await bodyBackground(page)).toBe(DARK_BACKGROUND);
  expect(await page.evaluate(() => "__sansRechargement" in window)).toBe(true);
  expect(page.url()).toBe(urlBefore);
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");

  // Après actualisation
  await page.reload({ waitUntil: "networkidle" });
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await expect(navToggle(page)).toHaveAttribute("aria-pressed", "true");

  // Sur d'autres pages, par navigation dans l'application puis par adresse directe
  await page.getByRole("link", { name: "Associations" }).first().click();
  await expect(page).toHaveURL(/\/associations$/);
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await page.goto("/connexion");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  expect(await bodyBackground(page)).toBe(DARK_BACKGROUND);

  // Retour au thème clair
  await page.waitForLoadState("networkidle");
  await navToggle(page).click();
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  expect(await bodyBackground(page)).toBe(LIGHT_BACKGROUND);
  await page.reload();
  await expect(html(page)).toHaveAttribute("data-theme", "light");

  expect(errors).toEqual([]);
});

test("le thème enregistré est appliqué avant le premier affichage (pas de flash)", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    // Valeur de data-theme au moment où <body> apparaît, avant tout rendu de la page
    const observer = new MutationObserver(() => {
      if (document.body) {
        Object.assign(window, { __themeAuPremierRendu: document.documentElement.getAttribute("data-theme") });
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto("/");
  expect(await page.evaluate(() => (window as unknown as { __themeAuPremierRendu?: string }).__themeAuPremierRendu)).toBe("dark");
});

test("le thème est conservé après une déconnexion et une nouvelle connexion", async ({ page }) => {
  test.setTimeout(90_000);
  const email = uniqueEmail("theme");
  await createAccountAndSignIn(page, "Camille", email);

  // Choix depuis la gestion du compte
  await openForm(page, "/parametres/compte");
  const section = page.getByRole("region", { name: "Thème" });
  await section.getByRole("button", { name: "Thème sombre" }).click();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  // Le bouton de la barre de navigation suit le même état
  await expect(navToggle(page)).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Menu de mon compte" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await expect(html(page)).toHaveAttribute("data-theme", "dark");

  await submitSignIn(page, email);
  await expect(page).toHaveURL(/\/calendrier$/);
  await page.reload();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  expect(await bodyBackground(page)).toBe(DARK_BACKGROUND);
});
