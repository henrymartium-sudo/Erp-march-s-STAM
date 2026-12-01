'use server'

import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import type { Banque, TypeDocument } from '@prisma/client'
import { ZodError } from 'zod'
import { prisma } from '@/lib/db/prisma'
import { requireAuth, requireRole } from '@/lib/utils/permissions'
import { logAction } from '@/lib/audit/logAction'
import { AUDIT_ACTION, AUDIT_ENTITY } from '@/lib/audit/constants'
import { ROLES_GESTION_BANQUES, banquesProposees, verdictSuppressionBanque } from '@/lib/banques/regles'
import { banqueSchema, updateBanqueSchema } from '@/lib/validations/banque'
import type { ActionResult } from '@/types'
import { ROLES_PAR_BANQUE } from '@/lib/cautions/onglets'
import { rapportGestionnaire, tableauDeTravail, type CautionExport } from '@/lib/cautions/rapport'
import { excelRapportGestionnaire, excelTableauDeTravail } from '@/lib/cautions/rapport-excel'
import { pdfRapportGestionnaire } from '@/lib/pdf/rapport-banque'

/** Fiche banque : ADMIN seulement (spec, US-26, 27 et 40). */
async function requireGestionBanques() {
  return requireRole([...ROLES_GESTION_BANQUES])
}

function nettoyer(v: string | null | undefined): string | null {
  return v ? v : null
}

/** Un nom déjà pris, sans tenir compte de la casse, pour ne pas recréer de variantes. */
async function nomDejaPris(nom: string, saufId?: string): Promise<boolean> {
  const existante = await prisma.banque.findFirst({
    where: { nom: { equals: nom, mode: 'insensitive' }, ...(saufId ? { id: { not: saufId } } : {}) },
    select: { id: true },
  })
  return existante !== null
}

function erreur(error: unknown, contexte: string): { success: false; error: string } {
  if (error instanceof Error && error.message.includes('Non authentifié')) {
    return { success: false, error: 'Vous devez être connecté' }
  }
  if (error instanceof Error && error.message.includes('Non autorisé')) {
    return { success: false, error: 'Seul un administrateur peut gérer les banques' }
  }
  if (error instanceof ZodError) {
    return { success: false, error: error.issues.map((e) => e.message).join(', ') }
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return { success: false, error: 'Une banque porte déjà ce nom' }
    if (error.code === 'P2025') return { success: false, error: 'La banque n\'existe pas' }
    if (error.code === 'P2003') {
      return { success: false, error: 'Cette banque porte des cautions : archivez-la au lieu de la supprimer' }
    }
  }
  console.error(`Erreur lors de ${contexte} :`, error)
  return { success: false, error: `Une erreur inattendue est survenue lors de ${contexte}` }
}

function revalider() {
  revalidatePath('/cautions')
}

// ============================================================================
// LECTURE
// ============================================================================

/** Banques proposées dans le formulaire de caution : actives seulement, triées par nom. */
export async function getBanquesProposees(): Promise<ActionResult<Pick<Banque, 'id' | 'nom' | 'actif'>[]>> {
  try {
    await requireAuth()
    const banques = await prisma.banque.findMany({
      where: { actif: true },
      select: { id: true, nom: true, actif: true },
    })
    return { success: true, data: banquesProposees(banques) }
  } catch (error) {
    return erreur(error, 'la lecture des banques')
  }
}

export type CautionRapport = CautionExport & {
  marche: (NonNullable<CautionExport['marche']> & { id: string }) | null
  opportunite: (NonNullable<CautionExport['opportunite']> & { id: string }) | null
}

/** Pièces de mainlevée candidates d'un rattachement (lib/cautions/piece.ts). */
const PIECES = {
  where: { deleted: false, type: { in: ['PV_OUVERTURE', 'PV_RECEPTION_DEFINITIVE'] as TypeDocument[] } },
  select: { id: true, type: true, deleted: true },
  orderBy: { createdAt: 'desc' as const },
}
export type BanqueRapport = Banque & { cautions: CautionRapport[] }

const NON_LIBEREE = { statut: { not: 'LIBEREE' as const } }

/** Cautions non libérées d'une banque, avec ce que la carte, la liste et les exports lisent. */
const CAUTIONS_RAPPORT = {
  where: NON_LIBEREE,
  select: {
    id: true, reference: true, type: true, statut: true, montant: true, dateEmission: true, dateEcheance: true, banqueId: true, demarcheType: true, demarcheDate: true,
    marche: { select: { id: true, numero: true, objet: true, statut: true, garantiesLiberees: true, autoriteContractanteNom: true, documents: PIECES } },
    opportunite: { select: { id: true, reference: true, objet: true, statut: true, autoriteContractante: true, documents: PIECES } },
  },
}

function enNombre<C extends { montant: Prisma.Decimal }>(cs: C[]): (Omit<C, 'montant'> & { montant: number })[] {
  return cs.map((c) => ({ ...c, montant: Number(c.montant) }))
}

/** Onglet « Par banque » : ADMIN et AVANCE. Banques actives, et archivées qui portent encore des cautions non libérées ;
 * cautions non libérées seulement. `sansBanque` = cautions non libérées sans banque de la liste (avant le regroupement). */
export async function getRapportBanques(): Promise<ActionResult<{ banques: BanqueRapport[]; sansBanque: number }>> {
  try {
    await requireRole([...ROLES_PAR_BANQUE])
    const [banques, sansBanque] = await Promise.all([
      prisma.banque.findMany({
        where: { OR: [{ actif: true }, { cautions: { some: NON_LIBEREE } }] },
        include: { cautions: CAUTIONS_RAPPORT },
      }),
      prisma.caution.count({ where: { ...NON_LIBEREE, banqueId: null } }),
    ])
    return {
      success: true,
      data: {
        banques: banques.sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' })).map((b) => ({ ...b, cautions: enNombre(b.cautions) })),
        sansBanque,
      },
    }
  } catch (error) {
    return erreur(error, 'la lecture du rapport par banque')
  }
}

// ============================================================================
// EXPORTS D'UNE BANQUE (ADMIN, AVANCE)
// ============================================================================

export type VarianteExportBanque = 'gestionnaire' | 'travail'
export type FormatExportBanque = 'xlsx' | 'pdf'

/** Rapport gestionnaire (PDF, Excel) ou tableau de travail interne (Excel) d'une banque. Mêmes données que la carte. */
export async function exportRapportBanque(
  banqueId: string,
  variante: VarianteExportBanque,
  format: FormatExportBanque,
): Promise<ActionResult<{ buffer: Buffer; filename: string }>> {
  try {
    const session = await requireRole([...ROLES_PAR_BANQUE])
    if (variante === 'travail' && format !== 'xlsx') return { success: false, error: 'Le tableau de travail ne sort qu\'en Excel' }
    const banque = await prisma.banque.findUnique({ where: { id: banqueId }, include: { cautions: CAUTIONS_RAPPORT } })
    if (!banque) return { success: false, error: 'La banque n\'existe pas' }

    const b = { ...banque, cautions: enNombre(banque.cautions) }
    const aujourdHui = new Date()
    const jour = aujourdHui.toISOString().slice(0, 10)
    const slug = b.nom.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'banque'
    const entete = { banque: b.nom, gestionnaire: b.gestionnaireNom, date: aujourdHui }

    let buffer: Buffer
    if (variante === 'travail') {
      buffer = await excelTableauDeTravail(entete, tableauDeTravail(b.cautions, aujourdHui))
    } else {
      const rapport = rapportGestionnaire(b.cautions, aujourdHui)
      buffer = format === 'pdf' ? await pdfRapportGestionnaire(entete, rapport) : await excelRapportGestionnaire(entete, rapport)
    }
    const filename = `${variante === 'travail' ? 'tableau-de-travail' : 'rapport'}_${slug}_${jour}.${format}`

    await logAction({
      userId: session.user.id,
      userEmail: session.user.email,
      action: AUDIT_ACTION.EXPORT,
      entityType: AUDIT_ENTITY.EXPORT,
      metadata: { format: format === 'pdf' ? 'PDF' : 'EXCEL', module: 'CAUTION', variante, banqueId },
    })
    return { success: true, data: { buffer, filename } }
  } catch (error) {
    if (error instanceof Error && error.message.includes('Non autorisé')) {
      return { success: false, error: 'Réservé aux rôles ADMIN et AVANCE' }
    }
    return erreur(error, "l'export du rapport de la banque")
  }
}

// ============================================================================
// ÉCRITURE (ADMIN)
// ============================================================================

export async function createBanque(data: unknown): Promise<ActionResult<Banque>> {
  try {
    const session = await requireGestionBanques()
    const v = banqueSchema.parse(data)
    if (await nomDejaPris(v.nom)) return { success: false, error: 'Une banque porte déjà ce nom' }

    const banque = await prisma.banque.create({
      data: {
        nom: v.nom,
        gestionnaireNom: nettoyer(v.gestionnaireNom),
        gestionnaireTelephone: nettoyer(v.gestionnaireTelephone),
        gestionnaireEmail: nettoyer(v.gestionnaireEmail),
      },
    })

    await logAction({
      userId: session.user.id,
      userEmail: session.user.email,
      action: AUDIT_ACTION.CREATE,
      entityType: AUDIT_ENTITY.BANQUE,
      entityId: banque.id,
      metadata: { nom: banque.nom },
    })
    revalider()
    return { success: true, data: banque }
  } catch (error) {
    return erreur(error, 'la création de la banque')
  }
}

export async function updateBanque(data: unknown): Promise<ActionResult<Banque>> {
  try {
    const session = await requireGestionBanques()
    const { id, ...v } = updateBanqueSchema.parse(data)
    if (await nomDejaPris(v.nom, id)) return { success: false, error: 'Une banque porte déjà ce nom' }

    const avant = await prisma.banque.findUnique({ where: { id }, select: { nom: true } })
    if (!avant) return { success: false, error: 'La banque n\'existe pas' }

    // Le nom libre des cautions suit la fiche tant que l'ancien code le lit (ADR 0001)
    const banque = await prisma.$transaction(async (tx) => {
      const b = await tx.banque.update({
        where: { id },
        data: {
          nom: v.nom,
          gestionnaireNom: nettoyer(v.gestionnaireNom),
          gestionnaireTelephone: nettoyer(v.gestionnaireTelephone),
          gestionnaireEmail: nettoyer(v.gestionnaireEmail),
        },
      })
      if (avant.nom !== b.nom) {
        await tx.caution.updateMany({ where: { banqueId: id }, data: { banqueNom: b.nom } })
      }
      return b
    })

    await logAction({
      userId: session.user.id,
      userEmail: session.user.email,
      action: AUDIT_ACTION.UPDATE,
      entityType: AUDIT_ENTITY.BANQUE,
      entityId: banque.id,
      metadata: avant.nom !== banque.nom ? { nom: banque.nom, ancienNom: avant.nom } : { nom: banque.nom },
    })
    revalider()
    return { success: true, data: banque }
  } catch (error) {
    return erreur(error, 'la modification de la banque')
  }
}

/** Archive (actif = false) ou réactive une banque. Une banque archivée disparaît du formulaire de caution. */
export async function archiverBanque(id: string, archiver: boolean): Promise<ActionResult<Banque>> {
  try {
    const session = await requireGestionBanques()
    const banque = await prisma.banque.update({ where: { id }, data: { actif: !archiver } })

    await logAction({
      userId: session.user.id,
      userEmail: session.user.email,
      action: AUDIT_ACTION.UPDATE,
      entityType: AUDIT_ENTITY.BANQUE,
      entityId: banque.id,
      metadata: { nom: banque.nom, actif: banque.actif },
    })
    revalider()
    return { success: true, data: banque }
  } catch (error) {
    return erreur(error, archiver ? 'l\'archivage de la banque' : 'la réactivation de la banque')
  }
}

/** Supprime une banque sans caution ; une banque qui a des cautions s'archive (la base refuse aussi : RESTRICT). */
export async function supprimerBanque(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireGestionBanques()
    const banque = await prisma.banque.findUnique({
      where: { id },
      select: { nom: true, _count: { select: { cautions: true } } },
    })
    if (!banque) return { success: false, error: 'La banque n\'existe pas' }

    const verdict = verdictSuppressionBanque(banque._count.cautions)
    if (!verdict.autorisee) return { success: false, error: verdict.message }

    await prisma.banque.delete({ where: { id } })
    await logAction({
      userId: session.user.id,
      userEmail: session.user.email,
      action: AUDIT_ACTION.DELETE,
      entityType: AUDIT_ENTITY.BANQUE,
      entityId: id,
      metadata: { nom: banque.nom },
    })
    revalider()
    return { success: true, data: { id } }
  } catch (error) {
    return erreur(error, 'la suppression de la banque')
  }
}
