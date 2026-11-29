import { expect, test } from "@playwright/test";

for (const [path, titre] of [
  ["/confidentialite", "Politique de confidentialité"],
  ["/mentions-legales", "Mentions légales"],
] as const) {
  test(`${path} répond 200 et affiche son titre`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
  });
}

test("le footer contient les liens légaux", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Mentions légales" })).toHaveAttribute("href", "/mentions-legales");
  await expect(footer.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/confidentialite");
});

test("l'inscription renvoie vers la politique de confidentialité", async ({ page }) => {
  await page.goto("/inscription");
  await expect(page.getByRole("link", { name: "politique de confidentialité" })).toHaveAttribute("href", "/confidentialite");
});