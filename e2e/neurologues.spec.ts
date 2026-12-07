import { expect, test } from "@playwright/test";

// Carte des neurologues (/annuaire/neurologues). Les données viennent de l'Annuaire Santé :
// les tests ne vérifient aucun nom de praticien, seulement le parcours.

test("un clic sur une région affiche ses neurologues et la région est dans l'URL", async ({ page }) => {
  await page.goto("/annuaire/neurologues");
  await expect(page.getByRole("heading", { name: "Trouver un neurologue", level: 1 })).toBeVisible();
  await expect(page.getByText("En exercice ne veut pas dire disponible")).toBeVisible();

  const carte = page.getByRole("navigation", { name: "Carte des régions de France" });
  await carte.getByRole("link", { name: /^Bretagne, \d+ neurologues?$/ }).click();

  await expect(page).toHaveURL(/\/annuaire\/neurologues\?region=bretagne#resultats$/);
  const resultats = page.getByRole("region", { name: "Bretagne" });
  await expect(resultats.getByRole("heading", { level: 3 }).first()).toBeVisible();
  await expect(carte.getByRole("link", { name: /^Bretagne,/ })).toHaveAttribute("aria-current", "page");

  // Le bouton Retour revient à la page sans région
  await page.goBack();
  await expect(page).toHaveURL(/\/annuaire\/neurologues$/);
  await expect(page.getByText("Choisissez une région sur la carte ou dans la liste pour afficher ses neurologues.")).toBeVisible();
});

test("les régions s'ouvrent au clavier, outre-mer compris", async ({ page }) => {
  await page.goto("/annuaire/neurologues");
  const lien = page
    .getByRole("navigation", { name: "Carte des régions de France" })
    .getByRole("link", { name: /^La Réunion,/ });
  await lien.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/region=la-reunion/);
  await expect(page.getByRole("heading", { name: "La Réunion", level: 2 })).toBeVisible();

  // Les 18 régions sont aussi dans la liste textuelle
  const liste = page.getByRole("navigation", { name: "Liste des régions" });
  await expect(liste.getByRole("link")).toHaveCount(18);
});

test("les filtres restent dans l'URL et une recherche sans résultat est annoncée", async ({ page }) => {
  await page.goto("/annuaire/neurologues?region=bretagne");
  await page.getByLabel("Ville ou code postal").fill("Ville fictive introuvable");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page).toHaveURL(/ville=Ville\+fictive\+introuvable/);
  await expect(page.getByText("Aucun neurologue ne correspond à ces critères dans cette région.")).toBeVisible();
});

test("une région inconnue dans l'URL affiche un avertissement", async ({ page }) => {
  await page.goto("/annuaire/neurologues?region=atlantide");
  await expect(page.getByText("La région demandée n'existe pas.", { exact: false })).toBeVisible();
});

test("une longue liste est découpée en pages qui gardent les filtres", async ({ page }) => {
  await page.goto("/annuaire/neurologues?region=ile-de-france&tri=ville");
  const resultats = page.getByRole("region", { name: "Île-de-France" });
  await expect(resultats.getByRole("article")).toHaveCount(30);
  await page.getByRole("navigation", { name: "Pages des résultats" }).getByRole("link", { name: "Page suivante" }).click();
  await expect(page).toHaveURL(/region=ile-de-france&tri=ville&page=2#resultats$/);
  await expect(page.getByText(/^Page 2 sur \d+$/)).toBeVisible();
});
