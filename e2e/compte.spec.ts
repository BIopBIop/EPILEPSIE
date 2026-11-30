import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createAccountAndSignIn, firstDay, submitSignIn, uniqueEmail, appAlert, PASSWORD } from "./helpers";

test("un visiteur non connecté est redirigé de /compte vers /connexion", async ({ page }) => {
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion$/);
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
    await pageB.goto("/compte");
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