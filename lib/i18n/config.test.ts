import { describe, expect, it } from "vitest";
import { isLocale, localeFromCookieHeader, matchAcceptLanguage, resolveLocale } from "@/lib/i18n/config";

describe("isLocale", () => {
  it("n'accepte que les langues prises en charge", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale("EN")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(42)).toBe(false);
  });
});

describe("matchAcceptLanguage", () => {
  it("choisit la première langue prise en charge selon les poids", () => {
    expect(matchAcceptLanguage("en-US,en;q=0.9,fr;q=0.8")).toBe("en");
    expect(matchAcceptLanguage("fr-BE,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(matchAcceptLanguage("de-DE,en;q=0.5,fr;q=0.7")).toBe("fr");
  });

  it("respecte l'ordre d'apparition à poids égal", () => {
    expect(matchAcceptLanguage("en,fr")).toBe("en");
    expect(matchAcceptLanguage("fr,en")).toBe("fr");
  });

  it("ignore les langues refusées (q=0) et les en-têtes inutilisables", () => {
    expect(matchAcceptLanguage("en;q=0,fr;q=0.1")).toBe("fr");
    expect(matchAcceptLanguage("de-DE,es")).toBeNull();
    expect(matchAcceptLanguage("")).toBeNull();
    expect(matchAcceptLanguage(null)).toBeNull();
    expect(matchAcceptLanguage("*")).toBeNull();
  });
});

describe("resolveLocale", () => {
  it("donne la priorité au cookie choisi par l'utilisateur", () => {
    expect(resolveLocale("fr", "en-US,en")).toBe("fr");
    expect(resolveLocale("en", "fr-FR")).toBe("en");
  });

  it("utilise la langue du navigateur sans cookie valide (première visite)", () => {
    expect(resolveLocale(undefined, "en-GB")).toBe("en");
    expect(resolveLocale("xx", "en-GB")).toBe("en");
  });

  it("revient au français par défaut", () => {
    expect(resolveLocale(undefined, undefined)).toBe("fr");
    expect(resolveLocale(null, "ja-JP")).toBe("fr");
  });
});

describe("localeFromCookieHeader", () => {
  it("lit le cookie de langue dans un en-tête Cookie brut", () => {
    expect(localeFromCookieHeader("a=1; langue=en; b=2")).toBe("en");
    expect(localeFromCookieHeader("langue=fr")).toBe("fr");
  });

  it("ignore une valeur inconnue ou un cookie absent", () => {
    expect(localeFromCookieHeader("langue=de")).toBeNull();
    expect(localeFromCookieHeader("lang=en")).toBeNull();
    expect(localeFromCookieHeader(null)).toBeNull();
  });
});
