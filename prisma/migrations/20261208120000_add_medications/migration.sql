-- Suivi des traitements médicamenteux (issue #105) : deux nouvelles tables liées à l'utilisateur,
-- supprimées en cascade avec le compte. Aucune donnée existante n'est modifiée.
-- CreateTable
CREATE TABLE "Medication" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dose" TEXT NOT NULL,
    "doseUnit" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "weekDays" INTEGER[],
    "times" TEXT[],
    "startDate" TEXT NOT NULL,
    "endDate" TEXT,
    "instructions" TEXT NOT NULL,
    "remindersEnabled" BOOLEAN NOT NULL DEFAULT false,
    "reminderMinutesBefore" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Medication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicationIntake" (
    "id" TEXT NOT NULL,
    "scheduledDate" TEXT NOT NULL,
    "scheduledTime" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "medicationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "MedicationIntake_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Medication_userId_idx" ON "Medication"("userId");

-- CreateIndex
CREATE INDEX "MedicationIntake_userId_scheduledDate_idx" ON "MedicationIntake"("userId", "scheduledDate");

-- CreateIndex
CREATE UNIQUE INDEX "MedicationIntake_medicationId_scheduledDate_scheduledTime_key" ON "MedicationIntake"("medicationId", "scheduledDate", "scheduledTime");

-- AddForeignKey
ALTER TABLE "Medication" ADD CONSTRAINT "Medication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicationIntake" ADD CONSTRAINT "MedicationIntake_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "Medication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicationIntake" ADD CONSTRAINT "MedicationIntake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

