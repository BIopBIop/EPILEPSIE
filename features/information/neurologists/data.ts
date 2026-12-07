import dataset from "@/features/information/neurologists/neurologists.json";
import type { NeurologistDataset } from "@/features/information/neurologists/types";

// Données produites par scripts/import-neurologists.ts (npm run neurologues:importer).
// Lues uniquement côté serveur : la page n'envoie au navigateur que la région affichée.
export const NEUROLOGIST_DATA = dataset as NeurologistDataset;
