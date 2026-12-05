import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createAccountAndSignIn, firstDay, submitSignIn, uniqueEmail, appAlert, PASSWORD } from "./helpers";

test("un visiteur non connecté est redirigé de /parametres/compte vers /connexion", async ({ page }) => {
  await page.goto("/parametres/compte");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("l'ancienne adresse /compte mène à /parametres/compte", async ({ page }) => {
  await createAccountAndSignIn(page, "Alice", uniqueEmail("alice"));
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/parametres\/compte$/);
});

test("affiche le compte, modifie le nom, change le mot de passe et déconnecte", async ({ page }) => {
  test.setTimeout(90_000);
  const email = uniqueEmail("alice");
  await createAccountAndSignIn(page, "Alice", email);

  // Accès par le menu de l'image utilisateur
  await page.getByRole("button", { name: "Menu de mon compte" }).click();
  await page.getByRole("navigation", { name: "Menu de mon compte" })
    .getByRole("link", { name: "Gestion du compte" }).click();
  await expect(page).toHaveURL(/\/parametres\/compte$/);
  await expect(page.getByRole("heading", { level: 1, name: "Gestion du compte" })).toBeVisible();

  // Informations du compte
  const infos = page.getByRole("region", { name: "Informations du compte" });
  await expect(infos.getByText(email)).toBeVisible();
  // Compte avec email : pas de formulaire d'ajout d'adresse
  await expect(page.getByRole("region", { name: "Ajouter une adresse e-mail" })).toHaveCount(0);
  await expect(infos.getByText("Alice", { exact: true })).toBeVisible();
  await expect(infos.locator("time")).toBeVisible();

  // Modification du nom
  await page.getByLabel("Nom affiché").fill("Alicia");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Tes informations ont été enregistrées." })).toBeVisible();
  await expect(infos.getByText("Alicia", { exact: true })).toBeVisible();

  // Mauvais mot de passe actuel : refus
  const newPassword = "nouveau-mdp-e2e-456";
  await page.getByLabel("Mot de passe actuel").fill("mauvais-mot-de-passe");
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirmer le nouveau mot de passe").fill(newPassword);
  await page.getByRole("button", { name: "Changer le mot de passe" }).click();
  await expect(appAlert(page)).toHaveText("Mot de passe actuel incorrect.");

  // Bon mot de passe : changement accepté
  await page.getByLabel("Mot de passe actuel").fill(PASSWORD);
  await page.getByRole("button", { name: "Changer le mot de passe" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Mot de passe modifié." })).toBeVisible();

  // Déconnexion depuis la page, puis la page redevient inaccessible
  await page.getByRole("button", { name: "Me déconnecter" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await page.goto("/parametres/compte");
  await expect(page).toHaveURL(/\/connexion$/);

  // L'ancien mot de passe ne fonctionne plus, le nouveau oui
  await submitSignIn(page, email);
  await expect(appAlert(page)).toBeVisible();
  await page.getByLabel(/Mot de passe/).fill(newPassword);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/calendrier$/);
});

test("B n'exporte pas les données de A et sa suppression n'efface pas celles de A", async ({ browser }) => {
  test.setTimeout(120_000);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();

  try {
    // A enregistre une crise reconnaissable
    await createAccountAndSignIn(pageA, "Alice", uniqueEmail("alice"));
    await firstDay(pageA).click();
    await pageA.getByRole("button", { name: "+ Noter une crise" }).click();
    await pageA.getByLabel("Type de crise").selectOption("Myoclonie");
    await pageA.getByRole("button", { name: "Enregistrer" }).click();
    await expect(pageA.getByText("Myoclonie à 12:00")).toBeVisible();

    // B exporte : le fichier ne contient rien de A
    const emailB = uniqueEmail("bob");
    await createAccountAndSignIn(pageB, "Bob", emailB);
    await pageB.goto("/parametres/compte");
    const downloadPromise = pageB.waitForEvent("download");
    await pageB.getByRole("button", { name: /Télécharger mes données/ }).click();
    const content = readFileSync(await (await downloadPromise).path(), "utf8");
    expect(content).toContain(emailB);
    expect(content).not.toContain("Myoclonie");
    expect(content).not.toContain("alice");
    expect(content).not.toMatch(/password|token/i);

    // Mauvais mot de passe : refus
    await pageB.getByRole("button", { name: "Supprimer mon compte" }).click();
    const dialog = pageB.getByRole("dialog");
    await dialog.getByLabel(/mot de passe/i).fill("mauvais-mot-de-passe");
    await dialog.getByRole("button", { name: "Supprimer définitivement" }).click();
    await expect(appAlert(pageB)).toHaveText("Mot de passe incorrect.");

    // Bon mot de passe : suppression, puis connexion impossible
    await dialog.getByLabel(/mot de passe/i).fill(PASSWORD);
    await dialog.getByRole("button", { name: "Supprimer définitivement" }).click();
    await expect(pageB).toHaveURL(/localhost:\d+\/$/);
    await submitSignIn(pageB, emailB);
    await expect(appAlert(pageB)).toBeVisible();

    // A n'a rien perdu
    await pageA.reload();
    await expect(pageA.getByText("1 crise ce mois-ci")).toBeVisible();
  } finally {
    await contextA.close().catch(() => undefined);
    await contextB.close().catch(() => undefined);
  }
});