// Import des neurologues depuis l'Annuaire Santé (Agence du numérique en santé).
// Source : extraction en libre accès des professionnels RPPS, Licence Ouverte v2.0,
// publiée chaque jour sur data.gouv.fr. Écrit features/information/neurologists/neurologists.json.
//
//   npm run neurologues:importer
//       télécharge la dernière extraction (≈ 850 Mo, lue en flux, jamais écrite sur disque)
//   npm run neurologues:importer -- ps-libreacces-personne-activite.txt --date=2026-12-07
//       lit un fichier déjà téléchargé ; --date indique la date de l'extraction
//
// Relançable à volonté : le fichier JSON est entièrement réécrit, trié de façon stable.

import { createReadStream } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import { createInterface } from "node:readline";
import { columnIndex, groupActivities, NEUROLOGY_SPECIALTIES, parseActivity, type Activity } from "../import";
import type { NeurologistDataset } from "../types";

const DATASET_ID = "69025e6c73d1f9b79ca3c365";
const DATASET_PAGE =
  "https://www.data.gouv.fr/datasets/annuaire-sante-extractions-des-donnees-en-libre-acces-des-professionnels-intervenant-dans-le-systeme-de-sante-rpps";
const RESOURCE_TITLE = "ps-libreacces-personne-activite.txt";
const OUTPUT = path.join(import.meta.dirname, "..", "neurologists.json");

type Source = { stream: NodeJS.ReadableStream; extractedAt: string };

async function latestExtraction(): Promise<Source> {
  const response = await fetch(`https://www.data.gouv.fr/api/1/datasets/${DATASET_ID}/`);
  if (!response.ok) throw new Error(`API data.gouv.fr indisponible (${response.status}).`);
  const dataset = (await response.json()) as { resources: { title: string; url: string; last_modified: string }[] };
  const resource = dataset.resources.find((r) => r.title === RESOURCE_TITLE);
  if (!resource) throw new Error(`Ressource « ${RESOURCE_TITLE} » introuvable dans le jeu de données.`);
  console.log(`Téléchargement de ${resource.url}`);
  const file = await fetch(resource.url);
  if (!file.ok || !file.body) throw new Error(`Téléchargement impossible (${file.status}).`);
  return { stream: Readable.fromWeb(file.body as WebReadableStream<Uint8Array>), extractedAt: resource.last_modified.slice(0, 10) };
}

function localExtraction(file: string, date: string | undefined): Source {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Avec un fichier local, indiquer la date de l'extraction : --date=AAAA-MM-JJ.");
  }
  return { stream: createReadStream(file), extractedAt: date };
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((arg) => !arg.startsWith("--"));
  const date = args.find((arg) => arg.startsWith("--date="))?.slice("--date=".length);
  const { stream, extractedAt } = file ? localExtraction(file, date) : await latestExtraction();

  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  let columns: ReturnType<typeof columnIndex> | undefined;
  let read = 0;
  const activities: Activity[] = [];
  for await (const line of lines) {
    if (!columns) {
      columns = columnIndex(line);
      continue;
    }
    read++;
    const activity = parseActivity(line, columns);
    if (activity) activities.push(activity);
  }
  if (!columns) throw new Error("Fichier vide.");

  const dataset: NeurologistDataset = {
    extractedAt,
    sourceUrl: DATASET_PAGE,
    specialties: NEUROLOGY_SPECIALTIES,
    neurologists: groupActivities(activities),
  };
  // Un neurologue par ligne : fichier compact, mais différences Git lisibles d'un import à l'autre
  const { neurologists, ...meta } = dataset;
  const head = JSON.stringify(meta, null, 2).slice(0, -2);
  const body = neurologists.map((neurologist) => `    ${JSON.stringify(neurologist)}`).join(",\n");
  await writeFile(OUTPUT, `${head},\n  "neurologists": [\n${body}\n  ]\n}\n`, "utf8");
  const sites = dataset.neurologists.reduce((sum, n) => sum + n.sites.length, 0);
  console.log(
    `${read} lignes lues, ${dataset.neurologists.length} neurologues et ${sites} lieux d'exercice écrits dans ${path.relative(process.cwd(), OUTPUT)}.`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
