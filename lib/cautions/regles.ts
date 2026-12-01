/**
 * Règles des cautions — module unique, fonctions pures, sans accès base.
 * Définitions : `DOMAINE.md` (registre des notions chiffrées, décisions D1-D6, T1-T2 du 2026-12-01) ; ADR 0003.
 * Tout code qui filtre ou classe des cautions par statut importe ces définitions au lieu de réécrire les littéraux.
 */

import type { StatutCaution, StatutMarche, StatutOpportunite, TypeCaution, TypeDemarche } from '@prisma/client'
import { ALERTE_CAUTION_SEUILS } from '@/lib/constants/caution'
import { PHASE_STATUTS } from '@/lib/utils/opportunite-filters'
import { joursDepuis } from '@/lib/tableau-de-bord/dates'

// ── Groupes de statuts ──────────────────────────────────────────────────────

/** Caution active : statut « active » (définition unique, D3). */
export const STATUT_CAUTION_ACTIVE = 'ACTIVE' as const satisfies StatutCaution
/** Caution non soldée : encore engagée à la banque (D2). */
export const STATUTS_CAUTION_NON_SOLDEE: StatutCaution[] = ['ACTIVE', 'EXPIREE']
/** Caution soldée : libérée ou appelée. */
export const STATUTS_CAUTION_SOLDEE: StatutCaution[] = ['LIBEREE', 'APPELEE']

export const estCautionActive = (s: StatutCaution) => s === STATUT_CAUTION_ACTIVE
export const estNonSoldee = (s: StatutCaution) => STATUTS_CAUTION_NON_SOLDEE.includes(s)
export const estSoldee = (s: StatutCaution) => STATUTS_CAUTION_SOLDEE.includes(s)

/** Libération (C1, Abel, 2026-12-01) : une caution de soumission ne passe à « libérée » que rattachée à une opportunité ;
 * sur un marché, elle est remplacée par la caution de bonne exécution. Les autres types se libèrent toujours.
 * Seule règle, appelée par le formulaire, la création, la modification et le bouton « Marquer libérée ». */
export function liberationAutorisee(c: { type: TypeCaution; opportuniteId?: string | null }): boolean {
  return c.type !== 'SOUMISSION' || !!c.opportuniteId
}
export const MESSAGE_LIBERATION_REFUSEE =
  'Une caution de soumission ne peut être libérée que rattachée à une opportunité (sur un marché, elle est remplacée par la caution de bonne exécution)'

/** Marchés terminés : une caution qui s'y rattache n'est plus nécessaire. */
export const MARCHES_TERMINES: StatutMarche[] = ['CLOTURE', 'RESILIE', 'ANNULE', 'INFRUCTUEUX']

// ── Seuils (D4, D6) ─────────────────────────────────────────────────────────

/** Prorogation proposée à 30 jours de l'échéance. */
export const SEUIL_PROROGATION_JOURS = ALERTE_CAUTION_SEUILS.ATTENTION
/** Démarche en attente relancée à 7 jours de l'échéance. */
export const SEUIL_RELANCE_JOURS = ALERTE_CAUTION_SEUILS.CRITIQUE

// ── Caution encore nécessaire, action proposée ──────────────────────────────

export interface CautionRegles {
  type: TypeCaution
  statut: StatutCaution
  dateEcheance: Date
  opportunite: { statut: StatutOpportunite } | null
  marche: { statut: StatutMarche; garantiesLiberees: boolean | null } | null
  /** Démarche lancée auprès de la banque, sans réponse saisie (DOMAINE.md, « Démarche en attente »). */
  demarcheType: TypeDemarche | null
  demarcheDate: Date | null
}

export type ActionCaution =
  | { type: 'aucune' }
  | { type: 'a-rattacher' }
  | { type: 'suivi-appel' }
  | { type: 'en-attente'; demarche: TypeDemarche; depuis: Date }
  | { type: 'prorogation'; urgente: boolean }
  | { type: 'mainlevee'; garantiesEnAttente: boolean; statutACorriger: boolean }

/** Encore nécessaire tant que l'offre est en cours, ou que le marché n'est ni terminé ni libéré de ses garanties.
 * Une caution sans rattachement relève de « à rattacher », pas de cette règle. */
export function cautionEncoreNecessaire(c: Pick<CautionRegles, 'opportunite' | 'marche'>): boolean {
  if (c.opportunite) return PHASE_STATUTS['en-cours'].includes(c.opportunite.statut)
  if (c.marche) return !MARCHES_TERMINES.includes(c.marche.statut) && c.marche.garantiesLiberees !== true
  return false
}

/** Démarche en attente : notée, et l'échéance est encore à plus du seuil de relance (D6). À 7 jours, l'action revient. */
export function demarcheEnAttente(c: Pick<CautionRegles, 'demarcheType' | 'demarcheDate' | 'dateEcheance'>, aujourdHui: Date): boolean {
  return c.demarcheType !== null && c.demarcheDate !== null && -joursDepuis(c.dateEcheance, aujourdHui) > SEUIL_RELANCE_JOURS
}

const jour = (d: Date) => d.toISOString().slice(0, 10)

/** Réponse de la banque saisie : l'échéance (au jour près) ou le statut change. Elle efface la démarche en attente (Q3). */
export function reponseBanqueSaisie(
  avant: { statut: StatutCaution; dateEcheance: Date },
  apres: { statut?: StatutCaution; dateEcheance?: Date },
): boolean {
  return (apres.statut !== undefined && apres.statut !== avant.statut)
    || (apres.dateEcheance !== undefined && jour(apres.dateEcheance) !== jour(avant.dateEcheance))
}

/** Action proposée (DOMAINE.md, « Action proposée »), hors pièce de mainlevée. L'appel et « à rattacher » priment sur la démarche. */
export function actionProposee(c: CautionRegles, aujourdHui: Date): ActionCaution {
  if (c.statut === 'APPELEE') return { type: 'suivi-appel' }
  if (!estNonSoldee(c.statut)) return { type: 'aucune' }
  if (!c.opportunite && !c.marche) return { type: 'a-rattacher' }
  if (demarcheEnAttente(c, aujourdHui)) return { type: 'en-attente', demarche: c.demarcheType!, depuis: c.demarcheDate! }

  const active = estCautionActive(c.statut)
  const dansJours = -joursDepuis(c.dateEcheance, aujourdHui)
  const echue = dansJours < 0

  if (c.marche?.statut === 'EXECUTE_ATTENTE_GARANTIES' && c.marche.garantiesLiberees !== true) {
    return { type: 'mainlevee', garantiesEnAttente: true, statutACorriger: false }
  }
  if (cautionEncoreNecessaire(c)) {
    return dansJours <= SEUIL_PROROGATION_JOURS ? { type: 'prorogation', urgente: echue } : { type: 'aucune' }
  }
  // Expirée comprise : la banque garde l'engagement jusqu'à la mainlevée avec le PV (Abel, 2026-12-01)
  return { type: 'mainlevee', garantiesEnAttente: false, statutACorriger: active && echue }
}
