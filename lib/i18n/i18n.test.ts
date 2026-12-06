import { describe, expect, it } from "vitest";
import { createI18n, getMessages, interpolate, withFrenchFallback } from "@/lib/i18n/i18n";
import { fr } from "@/lib/i18n/messages/fr";
import { en } from "@/lib/i18n/messages/en";

type Node = string | readonly string[] | { [key: string]: Node };

// Liste "chemin -> texte" de toutes les chaînes d'un dictionnaire (hors messages d'erreur)
function flatten(node: Node, path = ""): [string, string][] {
  if (typeof node === "string") return [[path, node]];
  if (Array.isArray(node)) return node.flatMap((item, i) => flatten(item, `${path}[${i}]`));
  return Object.entries(node)
    .filter(([key]) => !(path === "" && key === "errors"))
    .flatMap(([key, value]) => flatten(value as Node, path ? `${path}.${key}` : key));
}

const params = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("interpolate", () => {
  it("remplace les paramètres connus et laisse les autres", () => {
    expect(interpolate("Bonjour {name}", { name: "Léa" })).toBe("Bonjour Léa");
    expect(interpolate("{a} et {b}", { a: 1 })).toBe("1 et {b}");
    expect(interpolate("Sans paramètre")).toBe("Sans paramètre");
  });
});

describe("createI18n", () => {
  it("réutilise la même instance pour une langue", () => {
    expect(createI18n("en")).toBe(createI18n("en"));
  });

  it("choisit le pluriel selon les règles de chaque langue", () => {
    const forms = { one: "{count} crise", other: "{count} crises" };
    expect(createI18n("fr").plural(forms, 0)).toBe("0 crise");
    expect(createI18n("fr").plural(forms, 1)).toBe("1 crise");
    expect(createI18n("fr").plural(forms, 2)).toBe("2 crises");
    const { t, plural } = createI18n("en");
    expect(plural(t.communityStats.seizureCount, 0)).toBe("0 seizures");
    expect(plural(t.communityStats.seizureCount, 1)).toBe("1 seizure");
    expect(plural(t.communityStats.seizureCount, 1500)).toBe("1,500 seizures");
  });

  it("utilise la forme zero quand elle existe", () => {
    expect(createI18n("fr").plural({ zero: "Aucune", one: "{count}", other: "{count}" }, 0)).toBe("Aucune");
  });

  it("formate les nombres et les listes selon la langue", () => {
    const frI18n = createI18n("fr");
    const enI18n = createI18n("en");
    expect(frI18n.number(12.5)).toBe("12,5");
    expect(enI18n.number(12.5)).toBe("12.5");
    expect(frI18n.list(["a", "b", "c"])).toBe("a, b et c");
    expect(enI18n.list(["a", "b", "c"])).toBe("a, b and c");
  });
});

describe("traduction des messages d'erreur", () => {
  const { error } = createI18n("en");

  it("traduit un message exact", () => {
    expect(error("Ta session a expiré. Reconnecte-toi pour continuer.")).toBe(
      "Your session has expired. Sign in again to continue.",
    );
  });

  it("traduit un message à paramètres et ses noms de champ", () => {
    expect(error("L'année de naissance doit être comprise entre 1900 et 2026.")).toBe(
      "The year of birth must be between 1900 and 2026.",
    );
    expect(error("Consignes : 500 caractères au maximum.")).toBe("Instructions: 500 characters maximum.");
  });

  it("garde le message français quand aucune traduction n'existe", () => {
    expect(error("Message inconnu.")).toBe("Message inconnu.");
  });

  it("ne change rien en français", () => {
    expect(createI18n("fr").error("Ta session a expiré. Reconnecte-toi pour continuer.")).toBe(
      "Ta session a expiré. Reconnecte-toi pour continuer.",
    );
  });
});

describe("langue de secours", () => {
  it("complète un dictionnaire partiel avec le français", () => {
    const messages = withFrenchFallback({ nav: { home: "Inicio" } });
    expect(messages.nav.home).toBe("Inicio");
    expect(messages.nav.about).toBe("À propos");
    expect(messages.site.name).toBe(fr.site.name);
  });

  it("garde une liste de paragraphes entière, jamais mélangée", () => {
    const messages = withFrenchFallback({ communityStats: { methodItems: ["Solo uno"] } });
    expect(messages.communityStats.methodItems).toEqual(["Solo uno"]);
    expect(withFrenchFallback({}).communityStats.methodItems).toEqual(fr.communityStats.methodItems);
  });

  it("ignore une valeur de forme différente", () => {
    const messages = withFrenchFallback({ nav: "cassé" } as never);
    expect(messages.nav.home).toBe(fr.nav.home);
  });
});

describe("dictionnaire anglais", () => {
  const frTexts = new Map(flatten(fr as unknown as Node));
  const enTexts = new Map(flatten(getMessages("en") as unknown as Node));

  it("traduit chaque texte du français", () => {
    const missing = [...frTexts.keys()].filter((path) => !enTexts.has(path) || (frTexts.get(path) !== "" && enTexts.get(path) === ""));
    expect(missing).toEqual([]);
  });

  it("garde les mêmes paramètres que le français", () => {
    const mismatches = [...frTexts]
      .filter(([path, text]) => text !== "" && params(text).join() !== params(enTexts.get(path) ?? "").join())
      .map(([path]) => path);
    expect(mismatches).toEqual([]);
  });

  it("n'utilise dans chaque traduction d'erreur que des paramètres du message français", () => {
    const invalid = Object.entries(en.errors).filter(([source, target]) =>
      params(target).some((name) => !params(source).includes(name)),
    );
    expect(invalid).toEqual([]);
  });
});
