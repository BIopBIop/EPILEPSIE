import { expect, test, type Page } from "@playwright/test";
import { createAccountAndSignIn, firstDay, uniqueEmail } from "./helpers";

function expectSecurityHeaders(headers: Record<string, string>) {
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-powered-by"]).toBeUndefined();

  const csp = headers["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
}

// Relaie chaque violation CSP dans la console, pour la capter d'une page à l'autre
async function watchCspViolations(page: Page) {
  const violations: string[] = [];
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      console.error(`CSP_VIOLATION ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  page.on("console", (msg) => {
    if (msg.text().startsWith("CSP_VIOLATION")) violations.push(msg.text());
  });
  return violations;
}

test("les en-têtes de sécurité sont présents sur la page d'accueil", async ({ page }) => {
  const response = await page.goto("/");
  expectSecurityHeaders(response!.headers());
});

test("les en-têtes de sécurité sont présents sur /calendrier", async ({ page }) => {
  await createAccountAndSignIn(page, "Alice", uniqueEmail("alice"));
  const response = await page.goto("/calendrier");
  expectSecurityHeaders(response!.headers());
});

test("aucune violation de CSP sur les pages publiques", async ({ page }) => {
  const violations = await watchCspViolations(page);

  for (const route of [
    "/", "/articles", "/associations", "/annuaire", "/annuaire/neurologues?region=bretagne", "/connexion",
    "/inscription", "/about", "/contact",
    "/statistiques-globales",
  ]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }

  expect(violations).toEqual([]);
});

test("aucune violation de CSP : calendrier, export PDF, statistiques et fiche d'urgence", async ({ page }) => {
  test.setTimeout(120_000);
  const violations = await watchCspViolations(page);
  await createAccountAndSignIn(page, "Alice", uniqueEmail("alice"));

  await firstDay(page).click();
  await page.getByRole("button", { name: "+ Noter une crise" }).click();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Absence à 12:00")).toBeVisible();

  await page.getByLabel("Période à exporter").selectOption("all");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter en PDF" }).click();
  await download;

  await page.goto("/statistiques");
  await expect(page.getByText("Crises enregistrées")).toBeVisible();

  // Première visite : redirection vers le formulaire, puis affichage de la fiche
  await page.goto("/urgence");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(/\/urgence$/);
  await page.emulateMedia({ media: "print" });

  expect(violations).toEqual([]);
});