-- Inscription par identifiant (plugin username de Better Auth).
-- Colonnes facultatives : les comptes existants (inscrits avec un email) ne changent pas.

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "displayUsername" TEXT,
ADD COLUMN     "username" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "user_username_key" ON "user"("username");
