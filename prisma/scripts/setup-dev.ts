// Préparation complète de l'environnement LOCAL (issue #115) : npm run db:setup.
//
// 1. Applique les migrations sur la base de développement (DATABASE_URL_UNPOOLED, .env).
// 2. Applique les migrations sur la base de test (DATABASE_URL_TEST, .env.test), si elle est locale.
// 3. Crée les données fictives du compte de développement (seed-dev.ts).
//
// Uniquement des commandes non destructives (migrate deploy). Refuse toute base hébergée :
// pour Neon, appliquer les migrations à la main (voir prisma/README.md).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { isLocalDatabaseUrl } from "@/lib/database-driver";

function readEnvFile(path: string): Record<string, string> {
  try {
    return parse(readFileSync(path));
  } catch {
    return {};
  }
}

// Commandes fixes (aucune donnée extérieure) : shell nécessaire sous Windows pour trouver
// npx et npm (fichiers .cmd)
function run(label: string, command: "npx" | "npm", args: string[], env: Record<string, string>) {
  console.info(`\n> ${label}`);
  const options = { stdio: "inherit" as const, env: { ...process.env, ...env } };
  const result =
    process.platform === "win32"
      ? spawnSync(`${command} ${args.join(" ")}`, { ...options, shell: true })
      : spawnSync(command, args, options);
  if (result.status !== 0) {
    throw new Error(`Échec : ${label}. Vérifier que la base tourne (npm run db:up).`);
  }
}

function main() {
  const devEnv = { ...readEnvFile(".env"), ...process.env };
  const devUrl = devEnv.DATABASE_URL_UNPOOLED ?? "";
  const appUrl = devEnv.DATABASE_URL ?? "";
  if (!isLocalDatabaseUrl(devUrl) || !isLocalDatabaseUrl(appUrl)) {
    throw new Error(
      "DATABASE_URL et DATABASE_URL_UNPOOLED doivent désigner la base locale (copier .env.development.example en .env).",
    );
  }

  run("Migrations de la base de développement", "npx", ["prisma", "migrate", "deploy"], {
    DATABASE_URL_UNPOOLED: devUrl,
  });

  const testUrl = process.env.DATABASE_URL_TEST ?? readEnvFile(".env.test").DATABASE_URL_TEST ?? "";
  if (isLocalDatabaseUrl(testUrl)) {
    run("Migrations de la base de test", "npx", ["prisma", "migrate", "deploy"], {
      DATABASE_URL_UNPOOLED: testUrl,
    });
  } else {
    console.info("\nBase de test locale absente (.env.test) : migrations de test ignorées.");
  }

  run("Données fictives", "npm", ["run", "db:seed"], {});
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
