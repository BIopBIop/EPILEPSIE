import { devices, expect, test, type Page } from "@playwright/test";
import { createAccountAndSignIn, uniqueEmail } from "./helpers";

// Données fictives uniquement : aucun nom de médicament réel.

test("un visiteur non connecté est redirigé de /mes-traitements vers /connexion", async ({ page }) => {
  await page.goto("/mes-traitements");
  await expect(page).toHaveURL(/\/connexion$/);
});

// Ajout, prise, historique, désactivation des rappels, modification, archivage et suppression
async function parcoursComplet(page: Page) {
  await page.goto("/mes-traitements");
  await expect(page.getByRole("heading", { name: "Mes traitements", level: 1 })).toBeVisible();

  // Ajout d'un traitement quotidien à 00:00 : la prise est toujours passée, donc rappelée
  await page.getByRole("button", { name: "+ Ajouter un traitement" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Nom du médicament").fill("Traitement fictif E2E");
  await form.getByLabel(/Dose par prise/).fill("12,5");
  await form.getByLabel("Unité").selectOption("mg");
  await form.getByLabel("Horaire de prise 1").fill("00:00");
  await form.getByLabel("Activer les rappels").check();
  await form.getByRole("button", { name: "Ajouter le traitement" }).click();

  const actifs = page.getByRole("region", { name: /Traitements actifs/ });
  await expect(actifs.getByText("Traitement fictif E2E · 12,5 mg")).toBeVisible();
  const rappels = page.getByRole("region", { name: /Rappels/ });
  await expect(rappels.getByText("Prise prévue à 00:00 : Traitement fictif E2E")).toBeVisible();

  // Prise effectuée : le rappel disparaît, la prise figure dans l'historique après rechargement
  await page.getByRole("button", { name: "Prise effectuée : Traitement fictif E2E à 00:00" }).click();
  await expect(rappels).toBeHidden();
  await page.reload();
  const historique = page.getByRole("region", { name: /Historique des prises/ });
  await expect(historique.getByText("00:00 · Traitement fictif E2E")).toBeVisible();
  await expect(historique.getByText("Prise effectuée")).toBeVisible();
  await expect(rappels).toBeHidden();

  // Désactivation des rappels et modification de la dose
  await actifs.getByRole("button", { name: "Modifier le traitement Traitement fictif E2E" }).click();
  await page.getByRole("dialog").getByLabel(/Dose par prise/).fill("25");
  await page.getByRole("dialog").getByLabel("Activer les rappels").uncheck();
  await page.getByRole("dialog").getByRole("button", { name: "Enregistrer les modifications" }).click();
  await expect(actifs.getByText("Traitement fictif E2E · 25 mg")).toBeVisible();
  await expect(actifs.getByText("Rappels : désactivés")).toBeVisible();

  // Archivage : l'historique est conservé
  await actifs.getByRole("button", { name: "Archiver le traitement Traitement fictif E2E" }).click();
  const archives = page.getByRole("region", { name: /Traitements archivés/ });
  await expect(archives.getByText("Traitement fictif E2E · 25 mg")).toBeVisible();
  await page.reload();
  await expect(archives.getByText("Traitement fictif E2E · 25 mg")).toBeVisible();
  await expect(historique.getByText("00:00 · Traitement fictif E2E")).toBeVisible();

  // Suppression définitive, avec son historique
  await archives.getByRole("button", { name: "Supprimer le traitement Traitement fictif E2E" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Supprimer" }).click();
  await expect(archives.getByText("Aucun traitement archivé.")).toBeVisible();
  await page.reload();
  await expect(historique.getByText("Aucune prise enregistrée.")).toBeVisible();
}

test("ordinateur : un traitement est ajouté, suivi, modifié, archivé puis supprimé", async ({ page }) => {
  await createAccountAndSignIn(page, "Alice", uniqueEmail("trt"));
  await parcoursComplet(page);
});

test.describe("mobile", () => {
  const { defaultBrowserType: _browser, ...pixel } = devices["Pixel 7"];
  void _browser;
  test.use(pixel);

  test("mobile : le même parcours fonctionne sur un petit écran", async ({ page }) => {
    await createAccountAndSignIn(page, "Bob", uniqueEmail("trt-mobile"));
    await parcoursComplet(page);
  });
});
