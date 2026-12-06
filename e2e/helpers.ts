import { expect, type Page } from "@playwright/test";
import { markEmailVerified } from "./db";

export const PASSWORD = "motdepasse-e2e-123";

export function uniqueEmail(label: string) {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@e2e.local`;
}

// Identifiant unique de 3 à 30 caractères ; le préfixe e2e_ sert au nettoyage (db.ts)
export function uniqueUsername() {
  return `e2e_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// Ouvre une page de formulaire et attend la fin des chargements : un champ rempli avant
// l'hydratation de React serait remis à vide (le serveur de développement compile les
// scripts à la demande, l'hydratation peut donc arriver après les premières saisies).
export async function openForm(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
}

// Inscription par email. On attend la réponse de l'API plutôt qu'un affichage précis.
export async function signUp(page: Page, name: string, email: string) {
  await openForm(page, "/inscription");
  await page.getByLabel("Avec un email").check();
  await page.getByLabel("Prénom").fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/Mot de passe/).fill(PASSWORD);

  const response = page.waitForResponse(
    (r) => r.url().includes("/api/auth/sign-up/email") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "S'inscrire" }).click();
  expect((await response).ok()).toBe(true);
}

// Inscription avec un simple identifiant : la session est ouverte, on arrive sur /calendrier
export async function signUpWithUsername(page: Page, username: string) {
  await openForm(page, "/inscription");
  await page.getByLabel("Identifiant", { exact: true }).fill(username);
  await page.getByLabel(/Mot de passe/).fill(PASSWORD);
  await page.getByRole("button", { name: "S'inscrire" }).click();
  await expect(page).toHaveURL(/\/calendrier$/);
}

// Connexion avec un email ou un identifiant (même champ)
export async function submitSignIn(page: Page, email: string) {
  await openForm(page, "/connexion");
  await page.getByLabel("Identifiant ou email").fill(email);
  await page.getByLabel(/Mot de passe/).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

// Crée un compte vérifié et ouvre sa session : on arrive sur /calendrier
export async function createAccountAndSignIn(page: Page, name: string, email: string) {
  await signUp(page, name, email);
  await markEmailVerified(email);
  await submitSignIn(page, email);
  await expect(page).toHaveURL(/\/calendrier$/);
}

// Premier jour du mois affiché. On filtre sur le texte visible du bouton ("1" ou "1 ●"),
// pas sur son nom accessible, qui change quand le jour contient une crise.
// (?!\d) exclut "10", "11", etc.
export const firstDay = (page: Page) =>
  page.locator("button").filter({ hasText: /^\s*1(?!\d)/ });


// Message d'erreur de l'application. Next.js ajoute son propre role="alert"
// (#__next-route-announcer__) pour annoncer les changements de page : vide au chargement,
// il reçoit le titre de la page après une navigation côté client (clic sur un lien).
// On l'exclut par son id et on ne retient que les alertes qui contiennent du texte.
export const appAlert = (page: Page) =>
  page
    .getByRole("alert")
    .and(page.locator(":not(#__next-route-announcer__)"))
    .filter({ hasText: /\S/ });