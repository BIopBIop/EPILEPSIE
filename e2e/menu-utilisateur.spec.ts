import { expect, test } from "@playwright/test";
import { createAccountAndSignIn, uniqueEmail } from "./helpers";

test("le menu de l'image utilisateur ouvre, ferme et navigue", async ({ page }) => {
  await createAccountAndSignIn(page, "Alice", uniqueEmail("alice"));

  const button = page.getByRole("button", { name: "Menu de mon compte" });
  const menu = page.getByRole("navigation", { name: "Menu de mon compte" });

  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeHidden();

  // Ouverture, puis fermeture par un second clic
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(menu.getByRole("link")).toHaveCount(7);
  await button.click();
  await expect(menu).toBeHidden();

  // Fermeture par clic extérieur
  await button.click();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(menu).toBeHidden();

  // Fermeture par Échap, focus rendu au bouton
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();

  // Chaque lien mène à la bonne page
  for (const [name, url] of [
    ["Rendez-vous médicaux", /\/rendez-vous$/],
    ["Mes traitements", /\/mes-traitements$/],
    ["Statistiques", /\/statistiques$/],
    ["Fiche d'urgence", /\/urgence/],
    ["Gestion du compte", /\/parametres\/compte$/],
    ["Calendrier des crises", /\/calendrier$/],
    ["Articles et informations", /\/articles$/],
  ] as const) {
    await button.click();
    await menu.getByRole("link", { name }).click();
    await expect(page).toHaveURL(url);
    await expect(menu).toBeHidden();
  }
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test("le menu tient dans l'écran", async ({ page }) => {
    await createAccountAndSignIn(page, "Alice", uniqueEmail("alice"));

    await page.getByRole("button", { name: "Menu de mon compte" }).click();
    const menu = page.getByRole("navigation", { name: "Menu de mon compte" });
    await expect(menu).toBeVisible();

    const box = await menu.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);
    // La barre de navigation (logo, Urgence, avatar, menu) tient dans l'écran
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test("visiteur : la barre de navigation tient dans l'écran", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Urgence" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});