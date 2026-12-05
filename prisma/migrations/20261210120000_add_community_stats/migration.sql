-- Statistiques globales anonymisées (issue #106).
-- Migration additive : deux nouvelles tables vides, aucune donnée existante n'est modifiée.
-- CreateTable
CREATE TABLE "StatsConsent" (
    "userId" TEXT NOT NULL,
    "consented" BOOLEAN NOT NULL,
    "birthYear" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatsConsent_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "CommunityStatsSnapshot" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL,
    "contributors" INTEGER NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "CommunityStatsSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityStatsSnapshot_day_key" ON "CommunityStatsSnapshot"("day");

-- AddForeignKey
ALTER TABLE "StatsConsent" ADD CONSTRAINT "StatsConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

