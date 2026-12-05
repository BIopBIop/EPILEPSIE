import { describe, expect, it } from "vitest";
import { validateEmail, validateName, validatePasswordChange } from "@/features/account/validate";

describe("validateName", () => {
  it("accepte un nom et retire les espaces autour", () => {
    expect(validateName("  Alice  ")).toEqual({ ok: true, value: "Alice" });
  });

  it.each([
    ["vide", "   ", "Le nom ne peut pas être vide."],
    ["trop long", "a".repeat(51), "Le nom ne doit pas dépasser 50 caractères."],
    ["caractère de contrôle", "Ali\nce", "Le nom contient des caractères non autorisés."],
    ["pas une chaîne", 42, "Nom invalide."],
  ])("refuse : %s", (_label, input, error) => {
    expect(validateName(input)).toEqual({ ok: false, error });
  });

  it("accepte exactement 50 caractères", () => {
    expect(validateName("a".repeat(50)).ok).toBe(true);
  });
});

describe("validatePasswordChange", () => {
  const valid = { currentPassword: "ancien-mdp-123", newPassword: "nouveau-mdp-456" };

  it("accepte un changement valide et ne garde que les deux mots de passe", () => {
    expect(validatePasswordChange({ ...valid, userId: "pirate" })).toEqual({ ok: true, value: valid });
  });

  it.each([
    ["ancien mot de passe manquant", { currentPassword: "" }, "Saisis ton mot de passe actuel."],
    ["nouveau trop court", { newPassword: "court" }, "Le nouveau mot de passe doit contenir au moins 8 caractères."],
    ["nouveau trop long", { newPassword: "x".repeat(129) }, "Le nouveau mot de passe ne doit pas dépasser 128 caractères."],
    ["nouveau identique", { newPassword: "ancien-mdp-123" }, "Le nouveau mot de passe doit être différent de l'actuel."],
    ["ancien démesuré", { currentPassword: "x".repeat(129) }, "Mot de passe actuel incorrect."],
  ])("refuse : %s", (_label, override, error) => {
    expect(validatePasswordChange({ ...valid, ...override })).toEqual({ ok: false, error });
  });

  it("refuse une entrée absente", () => {
    expect(validatePasswordChange(undefined).ok).toBe(false);
  });
});

describe("validateEmail", () => {
  it("accepte une adresse, retire les espaces et passe en minuscules", () => {
    expect(validateEmail("  Camille@Exemple.FR ")).toEqual({ ok: true, value: "camille@exemple.fr" });
  });

  it.each([
    ["vide", "  ", "Saisis ton adresse email."],
    ["sans @", "camille.exemple.fr", "Adresse email invalide."],
    ["sans domaine", "camille@exemple", "Adresse email invalide."],
    ["avec espace", "cam ille@exemple.fr", "Adresse email invalide."],
    ["trop longue", `${"a".repeat(250)}@x.fr`, "Adresse email invalide."],
    ["adresse factice", "abc@no-email.invalid", "Adresse email invalide."],
    ["pas une chaîne", 42, "Adresse email invalide."],
  ])("refuse : %s", (_label, input, error) => {
    expect(validateEmail(input)).toEqual({ ok: false, error });
  });
});
