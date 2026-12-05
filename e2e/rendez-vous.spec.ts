import { expect, test } from "@playwright/test";
import { createAccountAndSignIn, uniqueEmail } from "./helpers";

// Date locale dans 30 jours, au format du champ (AAAA-MM-JJ) et à l'affichage (JJ/MM/AAAA)
function futureDate() {
  const d = new Date(Date.now() + 30 * 86_400_000);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { key, shown: key.split("-").reverse().join("/") };
}

test("un visiteur non connecté est redirigé de /rendez-vous vers /connexion", async ({ page }) => {
  await page.goto("/rendez-vous");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("un rendez-vous ajouté, modifié puis supprimé est bien enregistré", async ({ page }) => {
  await createAccountAndSignIn(page, "Alice", uniqueEmail("rdv"));
  const date = futureDate();

  await page.goto("/rendez-vous");
  await page.getByRole("button", { name: "+ Nouveau rendez-vous" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Date", { exact: true }).fill(date.key);
  await form.getByLabel("Heure", { exact: true }).fill("10:15");
  await form.getByLabel("Type de rendez-vous").selectOption("IRM");
  await form.getByLabel("Professionnel ou établissement").fill("Centre fictif");
  await form.getByLabel("Rappel").selectOption("7d");
  await form.getByRole("button", { name: "Ajouter le rendez-vous" }).click();

  const upcoming = page.getByRole("region", { name: /À venir/ });
  await expect(upcoming.getByText(`IRM · ${date.shown} à 10:15`)).toBeVisible();

  // Persisté en base et affiché dans le résumé du calendrier des crises
  await page.reload();
  await expect(upcoming.getByText("Rappel : 7 jours avant")).toBeVisible();
  await page.goto("/calendrier");
  const panel = page.getByRole("region", { name: "Prochains rendez-vous" });
  await expect(panel.getByText(`${date.shown} à 10:15 · Centre fictif`)).toBeVisible();

  await page.goto("/rendez-vous");
  await upcoming.getByRole("button", { name: `Modifier le rendez-vous IRM du ${date.shown} à 10:15` }).click();
  await page.getByRole("dialog").getByLabel("Type de rendez-vous").selectOption("EEG");
  await page.getByRole("dialog").getByRole("button", { name: "Enregistrer les modifications" }).click();
  await expect(upcoming.getByText(`EEG · ${date.shown} à 10:15`)).toBeVisible();

  await upcoming.getByRole("button", { name: `Supprimer le rendez-vous EEG du ${date.shown} à 10:15` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Supprimer" }).click();
  await expect(upcoming.getByText("Aucun rendez-vous à venir.")).toBeVisible();

  await page.reload();
  await expect(upcoming.getByText("Aucun rendez-vous à venir.")).toBeVisible();
});
