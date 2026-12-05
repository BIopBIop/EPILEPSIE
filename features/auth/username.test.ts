import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  isAllowedUsername,
  isPlaceholderEmail,
  usernameProblem,
  visibleEmail,
} from "@/features/auth/username";

describe("règles de l'identifiant", () => {
  it.each(["camille", "Camille_42", "a.b-c", "abc"])("accepte %s", (value) => {
    expect(isAllowedUsername(value)).toBe(true);
    expect(usernameProblem(value)).toBeNull();
  });

  it.each(["ab", "x".repeat(31)])("refuse une longueur hors limites : %s", (value) => {
    expect(usernameProblem(value)).toMatch(/entre 3 et 30/);
  });

  it.each(["élodie", "avec espace", "_camille", "a@b", "camille!"])("refuse les caractères non autorisés : %s", (value) => {
    expect(isAllowedUsername(value)).toBe(false);
    expect(usernameProblem(value)).toMatch(/ne peut contenir/);
  });

  it.each(["admin", "Admin", "ROOT", "support"])("refuse un mot réservé, quelle que soit la casse : %s", (value) => {
    expect(isAllowedUsername(value)).toBe(false);
    expect(usernameProblem(value)).toMatch(/réservé/);
  });
});

describe("adresse factice", () => {
  it("reconnaît le domaine réservé, quelle que soit la casse", () => {
    expect(isPlaceholderEmail("abc@no-email.invalid")).toBe(true);
    expect(isPlaceholderEmail(" ABC@No-Email.Invalid ")).toBe(true);
    expect(isPlaceholderEmail("alice@exemple.fr")).toBe(false);
    expect(isPlaceholderEmail(undefined)).toBe(false);
  });

  it("n'est jamais renvoyée pour l'affichage", () => {
    expect(visibleEmail("abc@no-email.invalid")).toBeNull();
    expect(visibleEmail("alice@exemple.fr")).toBe("alice@exemple.fr");
    expect(visibleEmail(null)).toBeNull();
  });
});

describe("authErrorMessage", () => {
  it("traduit les codes connus et les réponses 429", () => {
    expect(authErrorMessage({ code: "USERNAME_IS_ALREADY_TAKEN", message: "Username is already taken" })).toBe(
      "Cet identifiant est déjà pris. Choisis-en un autre.",
    );
    expect(authErrorMessage({ status: 429 })).toMatch(/Trop de tentatives/);
    expect(authErrorMessage({ message: "Autre" })).toBe("Autre");
    expect(authErrorMessage({})).toBe("Une erreur est survenue.");
  });
});
