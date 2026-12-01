/**
 * Pièce de mainlevée — fonction pure, sans accès base (DOMAINE.md, « Pièce de mainlevée » ; spec, « Pièce de mainlevée présente »).
 * Soumission, capacité financière → PV d'ouverture non supprimé sur l'opportunité ou le marché de la caution.
 * Bonne exécution, avance de démarrage, retenue de garantie → PV de réception définitive non supprimé sur le marché.
 * Le « PV de réception » général ne compte jamais : pas de faux ✓.
 */

import type { TypeCaution, TypeDocument } from '@prisma/client'

export type PieceMainlevee = Extract<TypeDocument, 'PV_OUVERTURE' | 'PV_RECEPTION_DEFINITIVE'>

export interface DocumentPiece { id: string; type: TypeDocument; deleted: boolean }

export interface CautionPiece {
  type: TypeCaution
  opportunite: { documents: DocumentPiece[] } | null
  marche: { documents: DocumentPiece[] } | null
}

export function pieceAttendue(type: TypeCaution): PieceMainlevee {
  return type === 'SOUMISSION' || type === 'CAPACITE_FINANCIERE' ? 'PV_OUVERTURE' : 'PV_RECEPTION_DEFINITIVE'
}

export function libellePiece(p: PieceMainlevee): string {
  return p === 'PV_OUVERTURE' ? "PV d'ouverture" : 'PV de réception définitive'
}

/** Pièce attendue, et le premier document qui la fournit (null = « pièce manquante »). */
export function pieceDeMainlevee(c: CautionPiece): { attendue: PieceMainlevee; documentId: string | null } {
  const attendue = pieceAttendue(c.type)
  const sources = attendue === 'PV_OUVERTURE'
    ? [...(c.opportunite?.documents ?? []), ...(c.marche?.documents ?? [])]
    : (c.marche?.documents ?? [])
  const trouve = sources.find((d) => d.type === attendue && !d.deleted)
  return { attendue, documentId: trouve?.id ?? null }
}
