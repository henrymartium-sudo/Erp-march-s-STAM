import { estCautionActive } from "@/lib/cautions/regles";
import { Suspense } from "react";
import { Metadata } from "next";
import { requireAuth, canWrite, canExport } from "@/lib/utils/permissions";
import { getCautions } from "@/lib/actions/cautions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RetryButton } from "@/components/shared/retry-button";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { ExportMenu } from "@/components/exports";
import { Plus } from "lucide-react";
import Link from "next/link";
import { CautionsContent } from "./_components/cautions-content";
import { Skeleton } from "@/components/ui/skeleton";
import type { SerializedCaution } from "@/types/serialized";
import { serializeMarche } from "@/lib/utils/serialize";
import { formatMontant } from "@/lib/utils/format";
import { DataPagination } from "@/components/ui/data-pagination";
import { shouldShowPagination } from "@/lib/utils/pagination";
import { redirect } from "next/navigation";
import { lireOngletCautions, peutVoirParBanque } from "@/lib/cautions/onglets";
import { peutGererBanques } from "@/lib/banques/regles";
import { getRapportBanques } from "@/lib/actions/banques";
import { OngletsCautions } from "@/components/cautions/onglets-cautions";
import { ParBanque } from "@/components/cautions/par-banque";

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Cautions & Garanties - ERP Marchés",
  description: "Gestion des cautions et garanties bancaires",
};

interface CautionsPageProps {
  searchParams: Promise<{
    type?: string;
    statut?: string;
    niveauAlerte?: string;
    search?: string;
    dateEmissionDebut?: string;
    dateEmissionFin?: string;
    dateEcheanceDebut?: string;
    dateEcheanceFin?: string;
    page?: string;
    onglet?: string;
    banque?: string;
  }>;
}

/**
 * Convertit un paramètre d'URL au format "yyyy-MM-dd" en Date.
 * Les bornes de fin couvrent la journée entière pour que le jour sélectionné
 * soit inclus dans le filtre.
 */
function parseDateParam(
  value: string | undefined,
  bound: 'start' | 'end'
): Date | undefined {
  if (!value) return undefined;
  const date = new Date(
    bound === 'end' ? `${value}T23:59:59.999` : `${value}T00:00:00`
  );
  return isNaN(date.getTime()) ? undefined : date;
}

/**
 * Sérialise une caution Prisma en objet plain pour le passage aux Client Components.
 * Convertit les Decimal en number et les Date en string ISO.
 */
function serializeCaution(caution: any): SerializedCaution {
  return {
    ...caution,
    montant: typeof caution.montant === 'number'
      ? caution.montant
      : Number(caution.montant),
    dateEmission: caution.dateEmission instanceof Date
      ? caution.dateEmission.toISOString()
      : String(caution.dateEmission),
    dateEcheance: caution.dateEcheance instanceof Date
      ? caution.dateEcheance.toISOString()
      : String(caution.dateEcheance),
    createdAt: caution.createdAt instanceof Date
      ? caution.createdAt.toISOString()
      : String(caution.createdAt),
    updatedAt: caution.updatedAt instanceof Date
      ? caution.updatedAt.toISOString()
      : String(caution.updatedAt),
    marche: caution.marche ? serializeMarche(caution.marche) : undefined,
  };
}

export default async function CautionsPage({ searchParams }: CautionsPageProps) {
  const session = await requireAuth();
  const role = (session.user as { role?: string } | undefined)?.role;
  const userCanWrite = canWrite(role);
  const userCanExport = canExport(role);
  const params = await searchParams;
  const onglet = lireOngletCautions(params.onglet);
  const voitParBanque = peutVoirParBanque(role);

  // « Par banque » : ADMIN et AVANCE, refus aussi par lien direct.
  if (onglet === "par-banque") {
    if (!voitParBanque) redirect("/cautions");
    const rapport = await getRapportBanques();
    return (
      <div className="space-y-6">
        <PageHeader title="Cautions & Garanties" description="Gestion et suivi des cautions bancaires" />
        <OngletsCautions onglet="par-banque">
          {rapport.success ? (
            <ParBanque
              banques={rapport.data.banques}
              sansBanque={rapport.data.sansBanque}
              banqueId={params.banque}
              aujourdHui={new Date()}
              peutGerer={peutGererBanques(role)}
            />
          ) : (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Erreur</CardTitle>
                <CardDescription>Impossible de charger les banques : {rapport.error}</CardDescription>
              </CardHeader>
              <CardContent><RetryButton /></CardContent>
            </Card>
          )}
        </OngletsCautions>
      </div>
    );
  }

  // Parse page number
  const currentPage = Number(params.page) || 1;

  // Récupérer les cautions avec filtres et pagination.
  // Tous les filtres de l'URL sont appliqués côté serveur : ils portent donc
  // sur l'ensemble des cautions, pas seulement sur la page courante.
  const result = await getCautions({
    type: params.type,
    statut: params.statut,
    niveauAlerte: params.niveauAlerte,
    search: params.search,
    dateEmissionDebut: parseDateParam(params.dateEmissionDebut, 'start'),
    dateEmissionFin: parseDateParam(params.dateEmissionFin, 'end'),
    dateEcheanceDebut: parseDateParam(params.dateEcheanceDebut, 'start'),
    dateEcheanceFin: parseDateParam(params.dateEcheanceFin, 'end'),
    page: currentPage,
  });

  if (!result.success) {
    return (
      <div className="container mx-auto py-8">
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Erreur</CardTitle>
            <CardDescription>
              Impossible de charger les cautions : {result.error}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RetryButton />
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: rawCautions, pagination } = result.data;

  // Sérialiser les cautions pour les Client Components
  const cautions = rawCautions.map(serializeCaution);

  // Calculs statistiques côté serveur
  const activeCautions = cautions.filter((c) => estCautionActive(c.statut));
  const criticalCount = cautions.filter((c) => {
    if (!estCautionActive(c.statut) || !c.dateEcheance) return false;
    const jours = Math.ceil(
      (new Date(c.dateEcheance).getTime() - Date.now()) /
        (1000 * 60 * 60 * 24)
    );
    return jours <= 7 && jours >= 0;
  }).length;
  const montantTotalActif = activeCautions.reduce(
    (sum, c) => sum + c.montant,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Cautions & Garanties"
        description="Gestion et suivi des cautions bancaires"
        count={pagination.totalItems}
        action={
          <>
            {userCanExport && (
              <ExportMenu
                type="cautions"
                filters={{
                  statut: params.statut,
                  type: params.type,
                  search: params.search,
                }}
              />
            )}
            {userCanWrite && (
              <Button asChild>
                <Link href="/cautions/nouvelle">
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle caution
                </Link>
              </Button>
            )}
          </>
        }
      />

      <CadreListe avecOnglets={voitParBanque}>
      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Cautions</CardDescription>
            <CardTitle className="text-2xl">{cautions.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Actives</CardDescription>
            <CardTitle className="text-2xl">
              {activeCautions.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Alertes Critiques</CardDescription>
            <CardTitle className="text-2xl text-destructive">
              {criticalCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Montant Total Actif</CardDescription>
            <CardTitle className="text-2xl">
              {formatMontant(montantTotalActif)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Liste des cautions */}
      <Suspense fallback={<CautionsListSkeleton />}>
        <CautionsContent
          cautions={cautions}
          canWrite={session.user?.role === "ADMIN" || session.user?.role === "AVANCE"}
        />
      </Suspense>

      {/* Pagination */}
      {shouldShowPagination(pagination.totalItems) && (
        <DataPagination pagination={pagination} />
      )}
      </CadreListe>
    </div>
  );
}

function CautionsListSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    </div>
  );
}

/** Onglet « Liste » : sous les onglets pour ADMIN et AVANCE, seul pour les autres rôles. */
function CadreListe({ avecOnglets, children }: { avecOnglets: boolean; children: React.ReactNode }) {
  if (avecOnglets) return <OngletsCautions onglet="liste">{children}</OngletsCautions>;
  return <div className="space-y-6">{children}</div>;
}
