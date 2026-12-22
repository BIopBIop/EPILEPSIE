// Génère les dictionnaires TypeScript de lib/i18n/messages depuis les JSON de Crowdin.
//
// L'inverse de export-to-crowdin.ts : une fois les traductions faites sur Crowdin et
// rapatriées dans crowdin/messages/<langue>.json, ce script en produit un module typé
// lib/i18n/messages/<langue>.ts, directement consommable par l'application.
//
// Usage :
//   npm run i18n:import            # toutes les langues présentes dans crowdin/messages (sauf fr)
//   npm run i18n:import -- en es   # seulement ces langues
//
// Règles :
// - fr.json sert de référence de structure et d'ordre des clés (jamais régénéré : le
//   français est la source, maintenu à la main dans fr.ts).
// - Une langue qui traduit TOUT est typée `Messages` ; une langue partielle est typée
//   `DeepPartial<Messages>` (les textes absents retombent en français via withFrenchFallback).
// - `errors` est un Record<string, string> : on n'y garde que les messages réellement
//   traduits (valeur différente de la clé française).
// - Les listes (tableaux) sont reprises seulement si elles sont complètes (même longueur
//   que la référence), conformément au remplacement « en entier » des listes par i18n.ts.
//
// Après génération d'une NOUVELLE langue, l'enregistrer à la main (le script le rappelle) :
//   1. lib/i18n/config.ts   : ajouter le code à LOCALES et ses réglages à LOCALE_SETTINGS ;
//   2. lib/i18n/i18n.ts      : importer le dictionnaire et l'ajouter à DICTIONARIES.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CROWDIN_DIR = join(REPO_ROOT, "crowdin", "messages");
const MESSAGES_DIR = join(REPO_ROOT, "lib", "i18n", "messages");
const REFERENCE_LOCALE = "fr";

type Json = string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };

function readJson(file: string): Obj {
  return JSON.parse(readFileSync(file, "utf8")) as Obj;
}

function isObject(v: Json | undefined): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Construit le sous-arbre d'une langue en suivant la structure de référence (hors `errors`).
// Renvoie la valeur à inclure, ou undefined si rien de traduisible n'est présent.
function buildSubtree(reference: Json, locale: Json | undefined): Json | undefined {
  if (typeof reference === "string") {
    return typeof locale === "string" ? locale : undefined;
  }

  if (Array.isArray(reference)) {
    // Liste reprise seulement si complète (même longueur, que des chaînes).
    if (
      Array.isArray(locale) &&
      locale.length === reference.length &&
      locale.every((x) => typeof x === "string")
    ) {
      return locale;
    }
    return undefined;
  }

  // Objet : on descend clé par clé dans l'ordre de la référence.
  const out: Obj = {};
  for (const [key, refChild] of Object.entries(reference)) {
    const child = isObject(locale) ? locale[key] : undefined;
    const built = buildSubtree(refChild, child);
    if (built !== undefined) out[key] = built;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

// Nombre de feuilles (chaînes + éléments de tableau) d'un arbre.
function countLeaves(node: Json): number {
  if (typeof node === "string") return 1;
  if (Array.isArray(node)) return node.length;
  return Object.values(node).reduce((n, c) => n + countLeaves(c), 0);
}

function generateLocale(locale: string, reference: Obj): void {
  const file = join(CROWDIN_DIR, `${locale}.json`);
  if (!existsSync(file)) {
    console.log(`⚠ ${locale} : crowdin/messages/${locale}.json introuvable, ignoré`);
    return;
  }
  const source = readJson(file);

  // Partie structurée (tout sauf `errors`).
  const { errors: _refErrors, ...refStructured } = reference;
  const structured = (buildSubtree(refStructured, source) ?? {}) as Obj;

  // `errors` : on reprend les traductions présentes dans le JSON. Crowdin (téléchargé avec
  // skip_untranslated_strings) ne renvoie que les messages réellement traduits ; une
  // traduction identique au français reste valide (certains libellés ne changent pas).
  const srcErrors = isObject(source.errors) ? source.errors : {};
  const errors: Obj = {};
  for (const [frMessage, translation] of Object.entries(srcErrors)) {
    if (typeof translation === "string") {
      errors[frMessage] = translation;
    }
  }

  const tree: Obj = { ...structured, errors };

  // Complétude : toutes les feuilles de la référence structurée sont-elles présentes ?
  const refLeaves = countLeaves(refStructured);
  const gotLeaves = countLeaves(structured);
  const complete = gotLeaves === refLeaves;
  const coverage = Math.round((gotLeaves / refLeaves) * 100);

  const type = complete ? "Messages" : "DeepPartial<Messages>";
  const imports = complete
    ? `import type { Messages } from "@/lib/i18n/messages/fr";`
    : `import type { Messages } from "@/lib/i18n/messages/fr";\nimport type { DeepPartial } from "@/lib/i18n/i18n";`;

  const header =
    `// Dictionnaire ${locale.toUpperCase()} — FICHIER GÉNÉRÉ depuis Crowdin.\n` +
    `// Ne pas éditer à la main : régénéré par « npm run i18n:import -- ${locale} »\n` +
    `// (voir crowdin/README.md). Les textes se corrigent sur Crowdin.\n` +
    (complete
      ? `// Traduction complète (${coverage} %), typée Messages.\n`
      : `// Traduction partielle (${coverage} %) : le reste retombe en français.\n`);

  const body = `export const ${locale}: ${type} = ${JSON.stringify(tree, null, 2)};\n`;
  const content = `${header}\n${imports}\n\n${body}`;

  const outFile = join(MESSAGES_DIR, `${locale}.ts`);
  writeFileSync(outFile, content, "utf8");

  const errCount = Object.keys(errors).length;
  console.log(
    `lib/i18n/messages/${locale}.ts — ${type}, ${gotLeaves}/${refLeaves} textes (${coverage} %), ${errCount} erreurs traduites`,
  );
  if (!complete) {
    console.log(`    langue partielle : si « ${locale} » n'est pas encore déclarée, l'ajouter à config.ts et i18n.ts.`);
  }
}

function main(): void {
  const reference = readJson(join(CROWDIN_DIR, `${REFERENCE_LOCALE}.json`));

  let locales = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  if (locales.length === 0) {
    locales = readdirSync(CROWDIN_DIR)
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""))
      .filter((l) => l !== REFERENCE_LOCALE);
  }

  if (locales.length === 0) {
    console.log("Aucune langue à générer dans crowdin/messages/ (hors fr).");
    return;
  }

  for (const locale of locales) {
    if (locale === REFERENCE_LOCALE) {
      console.log("fr est la source (fr.ts, à la main) : non régénéré.");
      continue;
    }
    generateLocale(locale, reference);
  }
}

main();
