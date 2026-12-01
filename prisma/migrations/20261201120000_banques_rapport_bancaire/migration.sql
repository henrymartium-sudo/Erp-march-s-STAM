-- Rapport bancaire, migration 1 (ADR 0001 à 0003) : purement additive.
-- Aucune colonne retirée, aucun champ rendu obligatoire, aucune donnée existante modifiée.

-- CreateEnum : démarche lancée auprès de la banque
CREATE TYPE "TypeDemarche" AS ENUM ('PROROGATION', 'MAINLEVEE');

-- AlterEnum : pièces de mainlevée (valeurs définitives, ADR 0003)
ALTER TYPE "TypeDocument" ADD VALUE 'PV_OUVERTURE';
ALTER TYPE "TypeDocument" ADD VALUE 'PV_RECEPTION_DEFINITIVE';

-- CreateTable : liste fermée des banques
CREATE TABLE "banques" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "gestionnaireNom" TEXT,
    "gestionnaireTelephone" TEXT,
    "gestionnaireEmail" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "banques_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "banques_nom_key" ON "banques"("nom");

-- AlterTable : lien facultatif caution → banque (rattachement par le script de regroupement), démarche
ALTER TABLE "cautions" ADD COLUMN     "banqueId" TEXT,
ADD COLUMN     "demarcheDate" TIMESTAMP(3),
ADD COLUMN     "demarcheType" "TypeDemarche";

-- CreateIndex
CREATE INDEX "cautions_banqueId_idx" ON "cautions"("banqueId");

-- AddForeignKey : une banque qui a des cautions ne se supprime pas
ALTER TABLE "cautions" ADD CONSTRAINT "cautions_banqueId_fkey" FOREIGN KEY ("banqueId") REFERENCES "banques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable : rattachement facultatif d'un document à une opportunité (ADR 0002)
ALTER TABLE "documents" ADD COLUMN     "opportuniteId" TEXT;

-- CreateIndex
CREATE INDEX "documents_opportuniteId_idx" ON "documents"("opportuniteId");

-- AddForeignKey : supprimer l'opportunité détache le document, il n'est jamais supprimé avec elle
ALTER TABLE "documents" ADD CONSTRAINT "documents_opportuniteId_fkey" FOREIGN KEY ("opportuniteId") REFERENCES "opportunites"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Un document est rattaché à une opportunité OU à un marché, jamais aux deux
ALTER TABLE "documents" ADD CONSTRAINT "documents_marche_ou_opportunite_check" CHECK ("marcheId" IS NULL OR "opportuniteId" IS NULL);
