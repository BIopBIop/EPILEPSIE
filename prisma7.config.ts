// prisma.config.ts
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // process.env plutôt que env() : env() lève une erreur si la variable manque, ce qui
    // faisait échouer `prisma generate` (lancé par `pnpm install`) sur un clone neuf, avant
    // la création du .env. generate n'a pas besoin de base ; migrate, studio et db, eux,
    // échouent toujours sans URL.
    url: process.env.DATABASE_URL_UNPOOLED,
  },
});
