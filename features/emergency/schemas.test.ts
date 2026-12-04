import { describe, expect, it } from "vitest";
import { emergencyCardSchema } from "@/features/emergency/schemas";
import { BLANK_EMERGENCY_CARD } from "@/features/emergency/types";
import { firstIssueMessage } from "@/lib/action-result";

const card = { ...BLANK_EMERGENCY_CARD, fullName: "Alex", contactPhone: "06 12 34 56 78" };

function messageFor(input: unknown): string | null {
  const parsed = emergencyCardSchema.safeParse(input);
  return parsed.success ? null : firstIssueMessage(parsed.error);
}

describe("emergencyCardSchema", () => {
  it("accepte une fiche valide", () => {
    expect(messageFor(card)).toBeNull();
  });

  it("retire les espaces de début et de fin", () => {
    expect(emergencyCardSchema.parse({ ...card, fullName: "  Alex  " }).fullName).toBe("Alex");
  });

  it.each([
    ["fullName", 100],
    ["usualDuration", 50],
    ["allergies", 500],
    ["doList", 1000],
  ] as const)("accepte %s à sa longueur maximale (%i) et refuse un caractère de plus", (field, max) => {
    const atLimit = { ...card, [field]: "x".repeat(max) };
    expect(messageFor(atLimit)).toBeNull();
    expect(messageFor({ ...card, [field]: "x".repeat(max + 1) })).toMatch(/caractères au maximum/);
  });

  it("refuse un nom vide ou composé d'espaces", () => {
    expect(messageFor({ ...card, fullName: "   " })).toBe("Nom complet : champ obligatoire.");
  });

  it("refuse un champ manquant", () => {
    const withoutAllergies: Record<string, unknown> = { ...card };
    delete withoutAllergies.allergies;
    expect(messageFor(withoutAllergies)).toBe("Allergies : champ manquant ou invalide.");
  });

  it("refuse un champ non textuel", () => {
    expect(messageFor({ ...card, medications: 3 })).toBe("Médicaments : champ manquant ou invalide.");
  });

  it.each(["06 12 34 56 78", "+33 6 12 34 56 78", "01.23.45.67.89", ""])("accepte le téléphone %j", (tel) => {
    expect(messageFor({ ...card, contactPhone: tel, neurologistPhone: tel })).toBeNull();
  });

  it.each(["abc", "06", "-0612345678"])("refuse le téléphone %j", (tel) => {
    expect(messageFor({ ...card, neurologistPhone: tel })).toBe("Téléphone du neurologue : numéro invalide.");
  });

  it("retire les champs inconnus, dont un userId injecté", () => {
    expect(emergencyCardSchema.parse({ ...card, userId: "pirate" })).not.toHaveProperty("userId");
  });
});
