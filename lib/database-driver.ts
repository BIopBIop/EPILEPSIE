// Choix du pilote PostgreSQL selon l'URL de connexion (issue #115).
//
// - « neon » : pilote serverless de Neon (WebSocket/HTTP). Il ne parle qu'au proxy de Neon et
//   ne sait pas joindre un PostgreSQL classique.
// - « pg » : pilote TCP standard (node-postgres), pour un PostgreSQL local (Docker) ou tout autre
//   hébergeur.
//
// Sans réglage, un hôte en *.neon.tech utilise « neon » et tout le reste « pg ».
// DATABASE_DRIVER=neon|pg force le choix (domaine personnalisé, proxy…).
// Fonctions pures, sans dépendance : partagées par lib/prisma.ts, e2e/db.ts et les scripts.

export type DatabaseDriver = "neon" | "pg";

const NEON_HOST_SUFFIX = ".neon.tech";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "host.docker.internal"]);

function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function isNeonDatabaseUrl(url: string): boolean {
  const host = hostnameOf(url);
  return host !== null && host.endsWith(NEON_HOST_SUFFIX);
}

// Vrai seulement pour une base sur la machine elle-même : sert de garde-fou aux scripts qui
// écrivent des données fictives, pour ne jamais toucher une base hébergée.
export function isLocalDatabaseUrl(url: string): boolean {
  const host = hostnameOf(url);
  return host !== null && LOCAL_HOSTS.has(host);
}

export function selectDatabaseDriver(url: string, override = process.env.DATABASE_DRIVER): DatabaseDriver {
  const forced = override?.trim().toLowerCase();
  if (forced === "neon" || forced === "pg") return forced;
  if (forced) throw new Error(`DATABASE_DRIVER invalide : « ${forced} » (valeurs possibles : neon, pg)`);
  return isNeonDatabaseUrl(url) ? "neon" : "pg";
}
