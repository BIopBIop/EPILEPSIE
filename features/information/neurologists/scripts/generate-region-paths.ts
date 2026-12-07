// Génère features/information/neurologists/region-paths.ts : les tracés SVG des 18 régions
// à partir des contours GeoJSON publiés par france-geojson (IGN Admin Express, Licence Ouverte).
//
//   npm run neurologues:carte                       # télécharge le fichier source
//   npm run neurologues:carte -- regions.geojson    # ou lit un fichier local
//
// Le script projette les coordonnées, simplifie les tracés (Douglas-Peucker), arrondit au
// dixième et écrit un module TypeScript versionné : la page n'appelle aucun service externe.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { REGIONS, type RegionSlug } from "../regions";

const SOURCE_URL =
  "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/regions-avec-outre-mer.geojson";
const OUTPUT = path.join(import.meta.dirname, "..", "region-paths.ts");

type Position = [number, number];
type Ring = Position[];
type Feature = {
  properties: { code: string; nom: string };
  geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
};

// Gabarit de la carte (unités du viewBox SVG)
const WIDTH = 600;
const MARGIN = 10;
const METRO_HEIGHT = 560;
const INSET_SIZE = 96;
const INSET_GAP = 16;
const INSET_TOP = METRO_HEIGHT + 24;
const LABEL_SPACE = 28;
const HEIGHT = INSET_TOP + INSET_SIZE + LABEL_SPACE;

// Tolérance de simplification et aire minimale d'une île conservée (unités du viewBox)
const TOLERANCE = 0.6;
const MIN_RING_AREA = 4;

function outerRings(feature: Feature): Ring[] {
  // Seul l'anneau extérieur de chaque polygone est utile : aucune région n'a de trou visible
  return feature.geometry.type === "Polygon"
    ? [feature.geometry.coordinates[0]]
    : feature.geometry.coordinates.map((polygon) => polygon[0]);
}

type Box = { x: number; y: number; width: number; height: number };

// Projection équirectangulaire corrigée par la latitude moyenne, ajustée dans un cadre
function projector(rings: Ring[], box: Box): (p: Position) => Position {
  const points = rings.flat();
  const lats = points.map((p) => p[1]);
  const midLat = ((Math.min(...lats) + Math.max(...lats)) / 2) * (Math.PI / 180);
  const xs = points.map((p) => p[0] * Math.cos(midLat));
  const ys = points.map((p) => -p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(box.width / (maxX - minX), box.height / (maxY - minY));
  const offsetX = box.x + (box.width - (maxX - minX) * scale) / 2;
  const offsetY = box.y + (box.height - (maxY - minY) * scale) / 2;
  return ([lon, lat]) => [offsetX + (lon * Math.cos(midLat) - minX) * scale, offsetY + (-lat - minY) * scale];
}

function distanceToSegment(p: Position, a: Position, b: Position): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// Douglas-Peucker itératif (pas de récursion profonde sur les longs contours)
function simplify(ring: Ring, tolerance: number): Ring {
  if (ring.length < 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack: [number, number][] = [[0, ring.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxDistance = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const distance = distanceToSegment(ring[i], ring[start], ring[end]);
      if (distance > maxDistance) [maxDistance, index] = [distance, i];
    }
    if (index !== -1 && maxDistance > tolerance) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  return ring.filter((_, i) => keep[i]);
}

function area(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(sum / 2);
}

const round = (n: number) => Math.round(n * 10) / 10;

function toPath(rings: Ring[]): string {
  return rings
    .map((ring) => {
      // Le dernier point GeoJSON répète le premier : « Z » ferme déjà le tracé
      const points = ring.slice(0, -1).map(([x, y]) => `${round(x)} ${round(y)}`);
      return `M${points.join("L")}Z`;
    })
    .join("");
}

function shape(rings: Ring[], project: (p: Position) => Position): string {
  const projected = rings.map((ring) => simplify(ring.map(project), TOLERANCE));
  const largest = Math.max(...projected.map(area));
  // Les petites îles disparaissent, jamais le contour principal de la région
  return toPath(projected.filter((ring) => ring.length >= 4 && (area(ring) >= MIN_RING_AREA || area(ring) === largest)));
}

async function loadSource(argument: string | undefined): Promise<{ features: Feature[] }> {
  if (argument) return JSON.parse(await readFile(argument, "utf8"));
  const response = await fetch(SOURCE_URL);
  if (!response.ok) throw new Error(`Téléchargement impossible (${response.status}) : ${SOURCE_URL}`);
  return response.json();
}

async function main() {
  const { features } = await loadSource(process.argv[2]);
  const byCode = new Map(features.map((feature) => [feature.properties.code, feature]));
  const metro = REGIONS.filter((region) => !region.overseas);
  const overseas = REGIONS.filter((region) => region.overseas);

  const featureOf = (code: string) => {
    const feature = byCode.get(code);
    if (!feature) throw new Error(`Région ${code} absente du fichier source.`);
    return feature;
  };

  const shapes: Partial<Record<RegionSlug, string>> = {};

  // Métropole et Corse : une seule projection commune
  const metroBox = { x: MARGIN, y: MARGIN, width: WIDTH - 2 * MARGIN, height: METRO_HEIGHT - 2 * MARGIN };
  const metroProject = projector(metro.flatMap((region) => outerRings(featureOf(region.code))), metroBox);
  for (const region of metro) shapes[region.slug] = shape(outerRings(featureOf(region.code)), metroProject);

  // Outre-mer : un encart par région, centré sur la ligne du bas
  const rowWidth = overseas.length * INSET_SIZE + (overseas.length - 1) * INSET_GAP;
  const insets = overseas.map((region, i) => {
    const box = {
      x: (WIDTH - rowWidth) / 2 + i * (INSET_SIZE + INSET_GAP),
      y: INSET_TOP,
      width: INSET_SIZE,
      height: INSET_SIZE,
    };
    const rings = outerRings(featureOf(region.code));
    const inner = { x: box.x + 8, y: box.y + 8, width: box.width - 16, height: box.height - 16 };
    shapes[region.slug] = shape(rings, projector(rings, inner));
    return { slug: region.slug, ...box };
  });

  const output = `// Fichier généré par features/information/neurologists/scripts/generate-region-paths.ts :
// ne pas modifier à la main. Contours : IGN Admin Express via france-geojson, Licence Ouverte.

import type { RegionSlug } from "@/features/information/neurologists/regions";

export const MAP_WIDTH = ${WIDTH};
export const MAP_HEIGHT = ${HEIGHT};

/** Cadres des encarts d'outre-mer (le nom de la région est affiché dessous) */
export const INSETS: { slug: RegionSlug; x: number; y: number; width: number; height: number }[] = ${JSON.stringify(insets)};

export const REGION_PATHS: Record<RegionSlug, string> = ${JSON.stringify(shapes, null, 2)};
`;
  await writeFile(OUTPUT, output, "utf8");
  console.log(`Tracés écrits dans ${path.relative(process.cwd(), OUTPUT)} (${Math.round(output.length / 1024)} Ko).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
