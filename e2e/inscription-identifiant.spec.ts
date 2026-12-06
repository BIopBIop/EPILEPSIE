import { expect, test } from "@playwright/test";
import { appAlert, openForm, PASSWORD, signUpWithUsername, submitSignIn, uniqueUsername } from "./helpers";

test("inscription avec un identifiant : avertissement, accès immédiat, aucun faux email affiché, ajout d'un email", async ({ page }) => {
  test.setTimeout(90_000);
  const username = uniqueUsername();

  await page.goto("/inscription");
  await expect(page.getByText(/tu ne pourras pas récupérer ton compte/)).toBeVisible();

  // Pas d'email à confirmer : la session est ouverte tout de suite
  await signUpWithUsername(page, username);

  await page.goto("/parametres/compte");
  const infos = page.getByRole("region", { name: "Informations du compte" });
  await expect(infos.getByText(username, { exact: true }).first()).toBeVisible();
  await expect(infos.getByText(/Aucune : compte créé avec un identifiant/)).toBeVisible();
  await expect(page.locator("body")).not.toContainText("no-email.invalid");

  // Ajout d'un email plus tard : un lien est envoyé, l'adresse n'est pas encore enregistrée
  const addEmail = page.getByRole("region", { name: "Ajouter une adresse e-mail" });
  await addEmail.getByLabel("Adresse e-mail à ajouter").fill("pas-une-adresse");
  await addEmail.getByRole("button", { name: "Envoyer le lien de confirmation" }).click();
  await expect(appAlert(page)).toHaveText("Adresse email invalide.");
  await addEmail.getByLabel("Adresse e-mail à ajouter").fill(`${username}@e2e.local`);
  await addEmail.getByRole("button", { name: "Envoyer le lien de confirmation" }).click();
  await expect(addEmail.getByRole("status")).toContainText("lien de confirmation vient d'y être envoyé");
  await page.reload();
  await expect(infos.getByText(/Aucune : compte créé avec un identifiant/)).toBeVisible();

  // Déconnexion puis reconnexion avec l'identifiant écrit en majuscules
  await page.getByRole("button", { name: "Me déconnecter" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await submitSignIn(page, username.toUpperCase());
  await expect(page).toHaveURL(/\/calendrier$/);
});

test("un identifiant déjà pris est refusé avec un message clair", async ({ page, browser }) => {
  const username = uniqueUsername();
  await signUpWithUsername(page, username);

  const other = await (await browser.newContext()).newPage();
  await openForm(other, "/inscription");
  const field = other.getByLabel("Identifiant", { exact: true });
  await field.fill(username);
  // Vérification en direct, avant l'envoi du formulaire
  await expect(other.getByText("Cet identifiant est déjà pris. Choisis-en un autre.")).toBeVisible();

  await other.getByLabel(/Mot de passe/).fill(PASSWORD);
  await other.getByRole("button", { name: "S'inscrire" }).click();
  await expect(appAlert(other)).toHaveText("Cet identifiant est déjà pris. Choisis-en un autre.");
  await expect(other).toHaveURL(/\/inscription$/);
});
