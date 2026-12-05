import { expect, test } from "@playwright/test";
import { createAccountAndSignIn, uniqueEmail } from "./helpers";

test("la page des statistiques globales est publique et explique l'anonymisation", async ({ page }) => {
  await page.goto("/statistiques-globales");
  await expect(page).toHaveURL(/\/statistiques-globales$/);
  await expect(page.getByRole("heading", { name: "Statistiques globales anonymisées", level: 1 })).toBeVisible();
  // Avec ou sans instantané calculé sur la base de test, aucune donnée nominative n'apparaît
  await expect(page.getByText("@e2e.local")).toHaveCount(0);
});

test("le consentement est demandé, enregistré, puis retiré depuis la gestion du compte", async ({ page }) => {
  test.setTimeout(90_000);
  await createAccountAndSignIn(page, "Alice", uniqueEmail("alice"));

  // Question posée sur le calendrier, sans choix présélectionné
  const prompt = page.getByRole("region", { name: "Aider la communauté avec des statistiques anonymes" });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByRole("radio", { name: /^Oui/ })).not.toBeChecked();
  await expect(prompt.getByRole("radio", { name: /^Non/ })).not.toBeChecked();

  await prompt.getByRole("radio", { name: /^Oui/ }).check();
  await prompt.getByRole("spinbutton", { name: /Année de naissance/ }).fill("1990");
  await prompt.getByRole("button", { name: "Valider mon choix" }).click();
  // Une fois la réponse donnée, la question n'est plus posée
  await expect(prompt).toBeHidden();

  await page.goto("/parametres/compte");
  const section = page.getByRole("region", { name: "Statistiques globales anonymisées" });
  await expect(section.getByText("tu contribues aux statistiques globales")).toBeVisible();
  await expect(section.getByRole("spinbutton", { name: /Année de naissance/ })).toHaveValue("1990");

  // Retrait
  await section.getByRole("radio", { name: /^Non/ }).check();
  await section.getByRole("button", { name: "Valider mon choix" }).click();
  await expect(section.getByRole("status")).toContainText("ne sont pas utilisées");
  await expect(section.getByText("tu ne contribues pas aux statistiques globales")).toBeVisible();

  // Le calendrier ne repose plus la question
  await page.goto("/calendrier");
  await expect(page.getByRole("region", { name: "Aider la communauté avec des statistiques anonymes" })).toHaveCount(0);
});

test("outils de développement : utilisateurs fictifs, recalcul immédiat puis suppression", async ({ page }) => {
  test.setTimeout(90_000);
  // playwright.config.ts active ENABLE_DEV_LOGIN : les outils sont visibles
  await page.goto("/statistiques-globales");
  const tools = page.getByRole("region", { name: /Outils de développement/ });

  await tools.getByRole("button", { name: "Ajouter des utilisateurs fictifs" }).click();
  await expect(tools.getByRole("status")).toContainText("40 utilisateurs fictifs créés (36 consentants");

  await tools.getByRole("button", { name: "Actualiser les statistiques maintenant" }).click();
  await expect(tools.getByRole("status")).toContainText("Statistiques recalculées");
  await expect(page.getByRole("img", { name: "Répartition des types de crises" })).toBeVisible();
  await page.screenshot({ path: "test-results/statistiques-globales-dev.png", fullPage: true });

  await tools.getByRole("button", { name: "Supprimer les utilisateurs fictifs" }).click();
  await expect(tools.getByRole("status")).toContainText("40 utilisateur(s) fictif(s) supprimé(s)");
  // Remet la page dans l'état sans les fictifs
  await tools.getByRole("button", { name: "Actualiser les statistiques maintenant" }).click();
  await expect(tools.getByRole("status")).toContainText("Statistiques recalculées");
});
