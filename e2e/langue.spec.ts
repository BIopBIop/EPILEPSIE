import { expect, test } from "@playwright/test";
import { createAccountAndSignIn, openForm, submitSignIn, uniqueEmail } from "./helpers";

// Système multilingue : détection de la langue du navigateur, choix dans la barre de
// navigation (bouton « FR »), préférence enregistrée dans le compte et restaurée à la connexion.

const html = (page: import("@playwright/test").Page) => page.locator("html");
// Bouton de langue de la barre de navigation : son nom donne la langue en cours
const navLanguage = (page: import("@playwright/test").Page, current: string) =>
  page.getByRole("button", { name: current, exact: true });

async function chooseLanguage(page: import("@playwright/test").Page, current: string, next: string) {
  await navLanguage(page, current).click();
  await page.getByRole("button", { name: new RegExp(`^${next}`) }).click();
}

// Le sélecteur ne réagit qu'une fois la page hydratée : on attend la fin des chargements
// (le serveur de développement compile les pages à la demande).
const open = openForm;

test("le français est la langue par défaut, sans préfixe d'adresse", async ({ page }) => {
  await page.goto("/");
  await expect(html(page)).toHaveAttribute("lang", "fr");
  await expect(navLanguage(page, "Langue : Français")).toHaveText("FR");
  expect(new URL(page.url()).pathname).toBe("/");
});

test.describe("navigateur en anglais", () => {
  test.use({ locale: "en-GB" });

  test("la première visite suit la langue du navigateur", async ({ page }) => {
    await page.goto("/associations");
    await expect(html(page)).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Associations" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Belgium", exact: true })).toBeVisible();
    // Aucun cookie n'est déposé tant que l'utilisateur n'a rien choisi
    expect((await page.context().cookies()).some((c) => c.name === "langue")).toBe(false);
  });

  test("une page inconnue affiche la page 404 traduite", async ({ page }) => {
    const response = await page.goto("/page-qui-n-existe-pas");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});

test("le choix de la barre de navigation change la langue et reste après rechargement", async ({ page }) => {
  await open(page, "/associations");
  await chooseLanguage(page, "Langue : Français", "English");
  await expect(html(page)).toHaveAttribute("lang", "en");
  await expect(page.getByRole("link", { name: "Switzerland", exact: true })).toBeVisible();

  const cookie = (await page.context().cookies()).find((c) => c.name === "langue");
  expect(cookie?.value).toBe("en");
  expect(cookie?.httpOnly).toBe(true);

  await page.reload({ waitUntil: "networkidle" });
  await expect(html(page)).toHaveAttribute("lang", "en");
  await expect(navLanguage(page, "Language: English")).toHaveText("EN");

  // Retour au français
  await chooseLanguage(page, "Language: English", "Français");
  await expect(html(page)).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("link", { name: "Suisse", exact: true })).toBeVisible();
});

test("la langue choisie dans le compte est restaurée après une nouvelle connexion", async ({ page }) => {
  test.setTimeout(90_000);
  const email = uniqueEmail("langue");
  await createAccountAndSignIn(page, "Camille", email);

  await open(page, "/parametres/compte");
  const section = page.getByRole("region", { name: "Langue" });
  await section.getByLabel("Langue").selectOption("en");
  await expect(page.getByRole("heading", { level: 1, name: "Account settings" })).toBeVisible();

  // Nouvel appareil : plus de session ni de cookie de langue, navigateur en français
  await page.context().clearCookies();
  await page.goto("/");
  await expect(html(page)).toHaveAttribute("lang", "fr");

  await submitSignIn(page, email);
  await expect(page).toHaveURL(/\/calendrier$/);
  await page.reload();
  await expect(html(page)).toHaveAttribute("lang", "en");

  // Dates et textes en anglais dans la gestion du compte
  await page.goto("/parametres/compte");
  await expect(page.getByRole("heading", { level: 1, name: "Account settings" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Language" }).getByLabel("Language")).toHaveValue("en");
});
