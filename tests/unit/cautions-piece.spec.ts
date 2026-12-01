import { test, expect } from '@playwright/test'
import type { TypeCaution, TypeDocument } from '@prisma/client'
import { pieceAttendue, pieceDeMainlevee, libellePiece, type DocumentPiece } from '../../lib/cautions/piece'

const doc = (id: string, type: TypeDocument, deleted = false): DocumentPiece => ({ id, type, deleted })

test.describe('Pièce de mainlevée attendue (DOMAINE.md)', () => {
  test('soumission et capacité financière : PV d\'ouverture ; les trois autres : PV de réception définitive', () => {
    const attendu: Record<TypeCaution, TypeDocument> = {
      SOUMISSION: 'PV_OUVERTURE',
      CAPACITE_FINANCIERE: 'PV_OUVERTURE',
      BONNE_EXECUTION: 'PV_RECEPTION_DEFINITIVE',
      AVANCE_DEMARRAGE: 'PV_RECEPTION_DEFINITIVE',
      RETENUE_GARANTIE: 'PV_RECEPTION_DEFINITIVE',
    }
    for (const [type, piece] of Object.entries(attendu)) expect(pieceAttendue(type as TypeCaution)).toBe(piece)
  })

  test('libellés affichés', () => {
    expect(libellePiece('PV_OUVERTURE')).toBe("PV d'ouverture")
    expect(libellePiece('PV_RECEPTION_DEFINITIVE')).toBe('PV de réception définitive')
  })
})

test.describe('Pièce de mainlevée présente ou manquante', () => {
  test('un PV d\'ouverture sur l\'opportunité vaut pour toutes ses cautions', () => {
    const opportunite = { documents: [doc('pv1', 'PV_OUVERTURE')] }
    for (const type of ['SOUMISSION', 'CAPACITE_FINANCIERE'] as const) {
      expect(pieceDeMainlevee({ type, opportunite, marche: null })).toEqual({ attendue: 'PV_OUVERTURE', documentId: 'pv1' })
    }
  })

  test('un PV d\'ouverture sur le marché vaut aussi', () => {
    expect(pieceDeMainlevee({ type: 'SOUMISSION', opportunite: null, marche: { documents: [doc('pv2', 'PV_OUVERTURE')] } }).documentId).toBe('pv2')
  })

  test('un « PV de réception » général ne vaut pas PV de réception définitive', () => {
    const marche = { documents: [doc('r1', 'PV_RECEPTION')] }
    expect(pieceDeMainlevee({ type: 'BONNE_EXECUTION', opportunite: null, marche })).toEqual({ attendue: 'PV_RECEPTION_DEFINITIVE', documentId: null })
  })

  test('le PV de réception définitive se cherche sur le marché seulement', () => {
    const opportunite = { documents: [doc('d1', 'PV_RECEPTION_DEFINITIVE')] }
    expect(pieceDeMainlevee({ type: 'RETENUE_GARANTIE', opportunite, marche: null }).documentId).toBeNull()
    expect(pieceDeMainlevee({ type: 'RETENUE_GARANTIE', opportunite: null, marche: { documents: [doc('d2', 'PV_RECEPTION_DEFINITIVE')] } }).documentId).toBe('d2')
  })

  test('un document supprimé ne compte pas', () => {
    const marche = { documents: [doc('d1', 'PV_RECEPTION_DEFINITIVE', true)] }
    expect(pieceDeMainlevee({ type: 'AVANCE_DEMARRAGE', opportunite: null, marche }).documentId).toBeNull()
    const avecVivant = { documents: [doc('d1', 'PV_RECEPTION_DEFINITIVE', true), doc('d3', 'PV_RECEPTION_DEFINITIVE')] }
    expect(pieceDeMainlevee({ type: 'AVANCE_DEMARRAGE', opportunite: null, marche: avecVivant }).documentId).toBe('d3')
  })

  test('un document d\'un autre type ne compte pas', () => {
    const opportunite = { documents: [doc('a', 'COURRIER'), doc('b', 'PV_RECEPTION_DEFINITIVE')] }
    expect(pieceDeMainlevee({ type: 'SOUMISSION', opportunite, marche: null }).documentId).toBeNull()
  })

  test('caution sans rattachement : pièce manquante', () => {
    expect(pieceDeMainlevee({ type: 'SOUMISSION', opportunite: null, marche: null })).toEqual({ attendue: 'PV_OUVERTURE', documentId: null })
  })
})
