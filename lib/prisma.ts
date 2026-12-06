// lib/prisma.ts
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { selectDatabaseDriver } from "@/lib/database-driver";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Neon (production, CI) : adaptateur serverless. PostgreSQL local (Docker) : adaptateur TCP
// standard, le pilote Neon ne sachant pas joindre une base classique. Voir database-driver.ts.
function createClient() {
  const connectionString = process.env.DATABASE_URL!;
  const adapter =
    selectDatabaseDriver(connectionString) === "neon"
      ? new PrismaNeon({ connectionString })
      : new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
