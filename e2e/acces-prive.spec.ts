import { expect, test } from "@playwright/test";

test("un visiteur non connecté est redirigé de /calendrier vers /connexion", async ({ page }) => {
  await page.goto("/calendrier");

  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole("heading", { name: "Se connecter" })).toBeVisible();
});

test("la page d'accueil affiche le calendrier de démonstration", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByText("Exemple : ces données sont fictives et ne sont pas enregistrées."),
  ).toBeVisible();
});

test("un visiteur non connecté peut consulter et imprimer la fiche d'urgence", async ({ page }) => {
  await page.goto("/urgence");

  await expect(page).toHaveURL(/\/urgence$/);
  await expect(page.getByRole("button", { name: "Imprimer la fiche" })).toBeVisible();
  await expect(page.getByText(/Connecte-toi pour remplir ta fiche/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Modifier" })).toHaveCount(0);
  await expect(page.locator("input, textarea")).toHaveCount(0);
});

test("la modification de la fiche d'urgence reste protégée", async ({ page }) => {
  await page.goto("/urgence/modifier");

  await expect(page).toHaveURL(/\/connexion$/);
});