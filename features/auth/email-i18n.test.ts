import { describe, expect, it } from "vitest";
import { emailLocale, localizedEmail } from "@/features/auth/email-i18n";

const request = (headers: Record<string, string>) => new Request("http://localhost/api/auth/x", { headers });

describe("emailLocale", () => {
  it("prend la langue enregistrée dans le compte en priorité", () => {
    expect(emailLocale({ locale: "en" }, request({ cookie: "langue=fr", "accept-language": "fr" }))).toBe("en");
  });

  it("utilise ensuite le cookie de langue, puis la langue du navigateur", () => {
    expect(emailLocale({ locale: null }, request({ cookie: "langue=en" }))).toBe("en");
    expect(emailLocale({}, request({ "accept-language": "en-US,en;q=0.9" }))).toBe("en");
  });

  it("revient au français sans indication", () => {
    expect(emailLocale({})).toBe("fr");
    expect(emailLocale({ locale: "de" }, request({}))).toBe("fr");
  });
});

describe("localizedEmail", () => {
  it("écrit l'email dans la langue choisie avec le nom et le lien", () => {
    const email = localizedEmail("resetPassword", "en", "Camille", "https://exemple.test/lien");
    expect(email.subject).toBe("Reset your password");
    expect(email.text).toContain("Hello Camille,");
    expect(email.text).toContain("https://exemple.test/lien");
  });

  it("garde le français par défaut", () => {
    const email = localizedEmail("verifyEmail", "fr", "Camille", "https://exemple.test/lien");
    expect(email.subject).toBe("Confirme ton adresse email");
    expect(email.text).toContain("Bonjour Camille,");
  });
});
