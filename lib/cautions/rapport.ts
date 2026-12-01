/**
 * Exports d'une banque — fonctions pures, sans accès base (spec du rapport bancaire, US-20 à 25 ; PRD, « Rapport gestionnaire »).
 * Rapport gestionnaire : remis tel quel à la banque, sans statut interne, note, action interne ni pièce manquante.
 * Tableau de travail : usage interne, toutes les colonnes.
 * Les deux partent des mêmes fonctions que la carte (`encoursBanque`, `ordonnerCautions`) : invariant `encours carte = total rapport`.
 */

import { STATUT_CAUTION_LABELS, TYPE_CAUTION_LABELS } from '@/lib/constants/caution'
import { encoursBanque, appeleesBanque, libelleAction, ordonnerCautions, type CautionBanque } from './banque'
import { estNonSoldee, actionProposee, type ActionCaution } from './regles'
import { libellePiece, pieceDeMainlevee, type DocumentPiece } from './piece'

export interface CautionExport extends CautionBanque {
  dateEmission: Date
  marche: (NonNullable<CautionBanque['marche']> & { documents: DocumentPiece[]; numero: string; objet: string; autoriteContractanteNom: string }) | null
  opportunite: (NonNullable<CautionBanque['opportunite']> & { documents: DocumentPiece[]; reference: string | null; objet: string; autoriteContractante: string }) | null
}

const OBJET_COURT = 60
const court = (s: string) => (s.length > OBJET_COURT ? `${s.slice(0, OBJET_COURT - 1).trimEnd()}…` : s)

function rattachement(c: CautionExport): { dossier: string; autorite: string } {
  if (c.marche) return { dossier: `Marché ${c.marche.numero} — ${court(c.marche.objet)}`, autorite: c.marche.autoriteContractanteNom }
  if (c.opportunite) {
    const ref = c.opportunite.reference ? `Dossier ${c.opportunite.reference}` : 'Dossier'
    return { dossier: `${ref} — ${court(c.opportunite.objet)}`, autorite: c.opportunite.autoriteContractante }
  }
  return { dossier: '', autorite: '' }
}

/** Demande adressée à la banque : prorogation ou mainlevée (proposée ou déjà notée). Rien pour les autres actions. */
export function demandeGestionnaire(a: ActionCaution): 'Prorogation' | 'Mainlevée' | '' {
  if (a.type === 'prorogation') return 'Prorogation'
  if (a.type === 'mainlevee') return 'Mainlevée'
  if (a.type === 'en-attente') return a.demarche === 'PROROGATION' ? 'Prorogation' : 'Mainlevée'
  return ''
}

export interface LigneGestionnaire {
  reference: string
  type: string
  montant: number
  dateEmission: Date
  dateEcheance: Date
  dossier: string
  autorite: string
  demande: string
  pieceJointe: string
}

/** Colonnes du rapport gestionnaire (PDF et Excel) : seules ces clés sortent. */
export const COLONNES_GESTIONNAIRE: { key: keyof LigneGestionnaire; header: string }[] = [
  { key: 'reference', header: 'Référence' },
  { key: 'type', header: 'Type' },
  { key: 'montant', header: 'Montant (FCFA)' },
  { key: 'dateEmission', header: 'Émission' },
  { key: 'dateEcheance', header: 'Échéance' },
  { key: 'dossier', header: 'Marché ou dossier' },
  { key: 'autorite', header: 'Autorité contractante' },
  { key: 'demande', header: 'Demande' },
  { key: 'pieceJointe', header: 'Pièce jointe' },
]

function ligneGestionnaire(c: CautionExport, aujourdHui: Date): LigneGestionnaire {
  const demande = demandeGestionnaire(actionProposee(c, aujourdHui))
  const piece = pieceDeMainlevee(c)
  return {
    reference: c.reference,
    type: TYPE_CAUTION_LABELS[c.type],
    montant: c.montant,
    dateEmission: c.dateEmission,
    dateEcheance: c.dateEcheance,
    ...rattachement(c),
    demande,
    // Pièce annoncée seulement quand elle existe et qu'une mainlevée est demandée (jamais « manquante »).
    pieceJointe: demande === 'Mainlevée' && piece.documentId ? libellePiece(piece.attendue) : '',
  }
}

export interface RapportGestionnaire {
  lignes: LigneGestionnaire[]
  appelees: LigneGestionnaire[]
  pied: { encours: number; nombre: number; mainlevees: number; prorogations: number; appelees: number }
}

export function rapportGestionnaire(cs: CautionExport[], aujourdHui: Date): RapportGestionnaire {
  const parEcheance = (a: CautionExport, b: CautionExport) => a.dateEcheance.getTime() - b.dateEcheance.getTime()
  const lignes = cs.filter((c) => estNonSoldee(c.statut)).sort(parEcheance).map((c) => ligneGestionnaire(c, aujourdHui))
  const appelees = cs.filter((c) => c.statut === 'APPELEE').sort(parEcheance).map((c) => ({ ...ligneGestionnaire(c, aujourdHui), demande: '', pieceJointe: '' }))
  const encours = encoursBanque(cs, aujourdHui)
  return {
    lignes,
    appelees,
    pied: {
      encours: encours.montant,
      nombre: encours.nombre,
      mainlevees: lignes.filter((l) => l.demande === 'Mainlevée').length,
      prorogations: lignes.filter((l) => l.demande === 'Prorogation').length,
      appelees: appeleesBanque(cs).montant,
    },
  }
}

export interface LigneTravail {
  reference: string
  type: string
  statut: string
  montant: number
  dateEmission: Date
  dateEcheance: Date
  dossier: string
  autorite: string
  action: string
  aTraiter: string
  demarche: string
  demarcheDate: Date | null
  pieceAttendue: string
  piece: string
}

export const COLONNES_TRAVAIL: { key: keyof LigneTravail; header: string; width: number }[] = [
  { key: 'reference', header: 'Référence', width: 18 },
  { key: 'type', header: 'Type', width: 28 },
  { key: 'statut', header: 'Statut', width: 12 },
  { key: 'montant', header: 'Montant (FCFA)', width: 16 },
  { key: 'dateEmission', header: 'Émission', width: 12 },
  { key: 'dateEcheance', header: 'Échéance', width: 12 },
  { key: 'dossier', header: 'Marché ou dossier', width: 40 },
  { key: 'autorite', header: 'Autorité contractante', width: 28 },
  { key: 'action', header: 'Action proposée', width: 28 },
  { key: 'aTraiter', header: 'Dans « À traiter »', width: 12 },
  { key: 'demarche', header: 'Démarche en cours', width: 16 },
  { key: 'demarcheDate', header: 'Démarche du', width: 12 },
  { key: 'pieceAttendue', header: 'Pièce attendue', width: 24 },
  { key: 'piece', header: 'Pièce', width: 16 },
]

/** Toutes les cautions non libérées, dans l'ordre de la liste d'une banque. */
export function tableauDeTravail(cs: CautionExport[], aujourdHui: Date): LigneTravail[] {
  return ordonnerCautions(cs, aujourdHui).map(({ caution: c, action, aTraiter }) => {
    const piece = pieceDeMainlevee(c)
    return {
      reference: c.reference,
      type: TYPE_CAUTION_LABELS[c.type],
      statut: STATUT_CAUTION_LABELS[c.statut],
      montant: c.montant,
      dateEmission: c.dateEmission,
      dateEcheance: c.dateEcheance,
      ...rattachement(c),
      action: libelleAction(action),
      aTraiter: aTraiter ? 'Oui' : 'Non',
      demarche: c.demarcheType ? (c.demarcheType === 'PROROGATION' ? 'Prorogation' : 'Mainlevée') : '',
      demarcheDate: c.demarcheDate,
      pieceAttendue: libellePiece(piece.attendue),
      piece: piece.documentId ? 'Pièce présente' : 'Pièce manquante',
    }
  })
}
