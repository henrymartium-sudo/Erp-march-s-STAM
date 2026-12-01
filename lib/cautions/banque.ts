/**
 * Rapport bancaire — chiffres d'une banque, fonctions pures, sans accès base.
 * Définitions : `DOMAINE.md` (« Encours d'une banque », « Cautions appelées d'une banque », « Actions à mener d'une banque »).
 * Actions à mener = cautions qui ont une ligne dans « À traiter » du tableau de bord (décision d'Abel, 2026-12-01, tâche 03).
 */

import { horizonDe, joursDepuis } from '@/lib/tableau-de-bord/dates'
import { actionProposee, estCautionActive, estNonSoldee, type ActionCaution, type CautionRegles } from './regles'

export interface CautionBanque extends CautionRegles {
  id: string
  reference: string
  montant: number
  banqueId: string | null
}

export interface Montant { montant: number; nombre: number }

/** Encours : cautions non soldées (actives et expirées), dont échues (échéance passée). */
export function encoursBanque(cs: CautionBanque[], aujourdHui: Date): Montant & { montantEchu: number } {
  const nonSoldees = cs.filter((c) => estNonSoldee(c.statut))
  return {
    montant: nonSoldees.reduce((s, c) => s + c.montant, 0),
    montantEchu: nonSoldees.filter((c) => joursDepuis(c.dateEcheance, aujourdHui) > 0).reduce((s, c) => s + c.montant, 0),
    nombre: nonSoldees.length,
  }
}

/** Cautions appelées : hors encours. */
export function appeleesBanque(cs: CautionBanque[]): Montant {
  const appelees = cs.filter((c) => c.statut === 'APPELEE')
  return { montant: appelees.reduce((s, c) => s + c.montant, 0), nombre: appelees.length }
}

/** Même condition que `construireATraiter` pour une caution : prorogation ou mainlevée, échéance dans l'horizon de 30 jours ou passée. */
export function estLigneATraiter(c: CautionRegles, aujourdHui: Date): boolean {
  const a = actionProposee(c, aujourdHui)
  return (a.type === 'prorogation' || a.type === 'mainlevee') && horizonDe(c.dateEcheance, aujourdHui) !== null
}

export interface SyntheseBanque {
  encours: ReturnType<typeof encoursBanque>
  appelees: Montant
  actives: number
  actionsAMener: number
  /** Démarches en attente de la banque : jamais comptées dans les actions à mener (D6). */
  enAttente: number
  aRattacher: number
}

export function syntheseBanque(cs: CautionBanque[], aujourdHui: Date): SyntheseBanque {
  return {
    encours: encoursBanque(cs, aujourdHui),
    appelees: appeleesBanque(cs),
    actives: cs.filter((c) => estCautionActive(c.statut)).length,
    actionsAMener: cs.filter((c) => estLigneATraiter(c, aujourdHui)).length,
    enAttente: cs.filter((c) => actionProposee(c, aujourdHui).type === 'en-attente').length,
    aRattacher: cs.filter((c) => actionProposee(c, aujourdHui).type === 'a-rattacher').length,
  }
}

/** Cautions affichées pour une banque : toutes sauf les libérées. */
export function cautionsListees<T extends Pick<CautionRegles, 'statut'>>(cs: T[]): T[] {
  return cs.filter((c) => c.statut !== 'LIBEREE')
}

function rang(a: ActionCaution): number {
  if (a.type === 'suivi-appel') return 0
  if (a.type === 'prorogation' && a.urgente) return 1
  if (a.type === 'mainlevee' && a.statutACorriger) return 2
  if (a.type === 'a-rattacher') return 3
  return 4
}

export interface LigneBanque<T extends CautionRegles> { caution: T; action: ActionCaution; aTraiter: boolean }

/** Ordre de la liste : appelées, prorogations urgentes, statuts à corriger, à rattacher, puis par échéance. */
export function ordonnerCautions<T extends CautionRegles>(cs: T[], aujourdHui: Date): LigneBanque<T>[] {
  return cautionsListees(cs)
    .map((c) => ({ caution: c, action: actionProposee(c, aujourdHui), aTraiter: estLigneATraiter(c, aujourdHui) }))
    .sort((a, b) => rang(a.action) - rang(b.action) || a.caution.dateEcheance.getTime() - b.caution.dateEcheance.getTime())
}

/** Libellé de l'action proposée, tel qu'affiché dans la liste d'une banque. */
export function libelleAction(a: ActionCaution): string {
  switch (a.type) {
    case 'suivi-appel': return "Suivi de l'appel"
    case 'a-rattacher': return 'À rattacher'
    case 'en-attente': return `En attente de la banque (${a.demarche === 'PROROGATION' ? 'prorogation' : 'mainlevée'})`
    case 'prorogation': return a.urgente ? 'Prorogation urgente' : 'Prorogation'
    case 'mainlevee':
      if (a.garantiesEnAttente) return 'Mainlevée (garanties à libérer)'
      return a.statutACorriger ? 'Mainlevée — statut à corriger' : 'Mainlevée'
    default: return 'Aucune action'
  }
}
