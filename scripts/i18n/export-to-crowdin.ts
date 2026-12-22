// Exporte les dictionnaires de lib/i18n/messages vers du JSON pour Crowdin.
//
// Crowdin ne sait pas lire des modules TypeScript comme sources de traduction : il lui
// faut du JSON. Ce script évalue fr.ts / en.ts (qui résolvent au passage les libellés
// importés de features/*/options) et écrit un JSON imbriqué par langue dans crowdin/messages/.
//
// - fr.json  : langue source (référence envoyée à Crowdin)
// - en.json  : traduction existante (pré-remplit le projet Crowdin)
//
// Lancer avec : npm run i18n:export   (voir package.json / crowdin/README.md)
//
// Feuilles acceptées : chaîne, tableau de chaînes, et objet pluriel { one, other, zero? }.
// L'ordre des clés du dictionnaire français est conservé pour des diffs JSON stables.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { fr } from "@/lib/i18n/messages/fr";
import { en } from "@/lib/i18n/messages/en";
import { LOCALES } from "@/lib/i18n/config";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT_DIR = join(REPO_ROOT, "crowdin", "messages");

// Dictionnaires à exporter. fr est la référence ; les autres doivent avoir la même forme.
const DICTS: Record<string, unknown> = { fr, en };

type Json = string | string[] | { [k: string]: Json };

// Vérifie et normalise une valeur du dictionnaire en JSON sérialisable, en signalant
// toute feuille d'un type inattendu (nombre, fonction, null…) avec son chemin.
function toJson(value: unknown, path: string): Json {
  if (typeof value === "string") return value;

  if (Array.isArray(value)) {
    return value.map((item, i) => {
      if (typeof item !== "string") {
        throw new Error(`Feuille non-chaîne dans un tableau à ${path}[${i}] (type ${typeof item})`);
      }
      return item;
    });
  }

  if (value && typeof value === "object") {
    const out: { [k: string]: Json } = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      out[key] = toJson(child, path ? `${path}.${key}` : key);
    }
    return out;
  }

  throw new Error(`Feuille inattendue à ${path} (type ${typeof value}) — attendu chaîne, tableau ou objet`);
}

// Nombre de chaînes traduisibles (feuilles) d'un arbre JSON, pour un contrôle rapide.
function countStrings(node: Json): number {
  if (typeof node === "string") return 1;
  if (Array.isArray(node)) return node.length;
  return Object.values(node).reduce((n, child) => n + countStrings(child), 0);
}

// Liste triée des chemins de feuilles, pour comparer la structure entre langues.
function leafPaths(node: Json, prefix = ""): string[] {
  if (typeof node === "string") return [prefix];
  if (Array.isArray(node)) return node.map((_, i) => `${prefix}[${i}]`);
  return Object.entries(node).flatMap(([k, child]) =>
    leafPaths(child, prefix ? `${prefix}.${k}` : k),
  );
}

// Cas particulier des messages d'erreur (lib/i18n/messages/*.ts, section `errors`).
// Côté français la table est vide : le message français sert lui-même de clé, et l'app
// retombe sur la clé quand une langue ne la traduit pas. Pour donner à Crowdin une source
// française, on reconstruit `errors` à partir de l'union des clés de toutes les langues :
// - fr.json : identité (clé française -> clé française), c'est le texte à traduire ;
// - autres  : la traduction fournie, sinon la clé française en secours.
function normalizeErrors(trees: Record<string, Json>): void {
  const keys = new Set<string>();
  for (const tree of Object.values(trees)) {
    const errs = (tree as Record<string, Json>).errors;
    if (errs && typeof errs === "object" && !Array.isArray(errs)) {
      for (const k of Object.keys(errs)) keys.add(k);
    }
  }
  const sortedKeys = [...keys].sort((a, b) => a.localeCompare(b, "fr"));

  for (const [locale, tree] of Object.entries(trees)) {
    const original = ((tree as Record<string, Json>).errors ?? {}) as Record<string, Json>;
    const rebuilt: { [k: string]: Json } = {};
    for (const k of sortedKeys) {
      rebuilt[k] = locale === "fr" ? k : (typeof original[k] === "string" ? original[k] : k);
    }
    (tree as Record<string, Json>).errors = rebuilt;
  }
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });

  const trees: Record<string, Json> = {};
  for (const locale of Object.keys(DICTS)) {
    trees[locale] = toJson(DICTS[locale], "");
  }
  normalizeErrors(trees);

  const referencePaths = leafPaths(trees.fr).sort();

  for (const locale of Object.keys(trees)) {
    const tree = trees[locale];
    const json = JSON.stringify(tree, null, 2) + "\n";
    const file = join(OUT_DIR, `${locale}.json`);
    writeFileSync(file, json, "utf8");

    // Contrôle de parité : chaque langue doit couvrir exactement les clés du français.
    const paths = leafPaths(tree).sort();
    const missing = referencePaths.filter((p) => !paths.includes(p));
    const extra = paths.filter((p) => !referencePaths.includes(p));
    const parity =
      locale === "fr"
        ? ""
        : missing.length || extra.length
          ? `  ⚠ ${missing.length} clé(s) manquante(s), ${extra.length} en trop`
          : "  ✓ clés alignées sur le français";

    console.log(`crowdin/messages/${locale}.json — ${countStrings(tree)} chaînes${parity}`);
    if (locale !== "fr" && missing.length) {
      console.log(`    manquantes : ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? "…" : ""}`);
    }
  }

  // Rappel : les langues déclarées dans config.ts mais sans dictionnaire exporté ici
  // tomberont en français côté Crowdin tant que leur fichier n'existe pas.
  const exported = new Set(Object.keys(DICTS));
  const declaredMissing = LOCALES.filter((l) => !exported.has(l));
  if (declaredMissing.length) {
    console.log(`Langues déclarées sans dictionnaire exporté : ${declaredMissing.join(", ")}`);
  }
}

main();
