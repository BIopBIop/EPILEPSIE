import { describe, expect, it } from "vitest";
import { assertEmailChangeAllowed, withPlaceholderEmail } from "@/features/auth/username-signup";

const makeId = () => "id-fixe";

describe("withPlaceholderEmail", () => {
  it("ajoute une adresse factice à une inscription par identifiant sans email", () => {
    const body = { name: "camille", username: "camille", password: "x", email: "" };
    expect(withPlaceholderEmail("/sign-up/email", body, makeId)).toEqual({
      ...body,
      email: "id-fixe@no-email.invalid",
    });
    expect(withPlaceholderEmail("/sign-up/email", { username: "camille" }, makeId)?.email).toBe(
      "id-fixe@no-email.invalid",
    );
  });

  it("génère une adresse différente à chaque inscription par défaut", () => {
    const a = withPlaceholderEmail("/sign-up/email", { username: "a1b" })?.email;
    const b = withPlaceholderEmail("/sign-up/email", { username: "a1b" })?.email;
    expect(a).not.toBe(b);
  });

  it("ne change rien à une inscription avec un vrai email", () => {
    expect(withPlaceholderEmail("/sign-up/email", { email: "alice@exemple.fr" }, makeId)).toBeNull();
    expect(withPlaceholderEmail("/sign-up/email", { email: "alice@exemple.fr", username: "alice" }, makeId)).toBeNull();
  });

  it("refuse une adresse factice envoyée par le navigateur", () => {
    expect(() =>
      withPlaceholderEmail("/sign-up/email", { email: "pirate@NO-EMAIL.invalid", username: "x" }, makeId),
    ).toThrow("Adresse email invalide");
  });

  it("ignore les autres routes et les corps vides", () => {
    expect(withPlaceholderEmail("/sign-in/username", { username: "camille" }, makeId)).toBeNull();
    expect(withPlaceholderEmail(undefined, { username: "camille" }, makeId)).toBeNull();
    expect(withPlaceholderEmail("/sign-up/email", undefined, makeId)).toBeNull();
  });
});

describe("assertEmailChangeAllowed", () => {
  const placeholder = "0b1c@no-email.invalid";

  it("autorise un compte sans email à ajouter une vraie adresse", () => {
    expect(() => assertEmailChangeAllowed("/change-email", placeholder, { newEmail: "camille@exemple.fr" })).not.toThrow();
  });

  it("refuse un compte qui a déjà un vrai email ou sans session", () => {
    expect(() => assertEmailChangeAllowed("/change-email", "alice@exemple.fr", { newEmail: "b@exemple.fr" })).toThrow(
      "Ton compte a déjà une adresse email.",
    );
    expect(() => assertEmailChangeAllowed("/change-email", undefined, { newEmail: "b@exemple.fr" })).toThrow();
  });

  it("refuse une nouvelle adresse factice", () => {
    expect(() => assertEmailChangeAllowed("/change-email", placeholder, { newEmail: "x@no-email.invalid" })).toThrow(
      "Adresse email invalide",
    );
  });

  it("ignore les autres routes", () => {
    expect(() => assertEmailChangeAllowed("/update-user", "alice@exemple.fr", {})).not.toThrow();
  });
});
