import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  banquesProposees,
  peutGererBanques,
  verdictSuppressionBanque,
} from '../../lib/banques/regles'
import { banqueSchema, updateBanqueSchema } from '../../lib/validations/banque'

test.describe('droits sur la fiche banque', () => {
  test('seul l\'ADMIN crée, modifie, archive ou supprime une banque', () => {
    expect(peutGererBanques('ADMIN')).toBe(true)
    for (const role of ['AVANCE', 'EXPLOITATION', 'VISITEUR', '', undefined, null]) {
      expect(peutGererBanques(role), String(role)).toBe(false)
    }
  })

  test('chaque action d\'écriture sur les banques vérifie le rôle avant tout accès à la base', () => {
    const source = readFileSync(join(process.cwd(), 'lib/actions/banques.ts'), 'utf8')
    for (const nom of ['createBanque', 'updateBanque', 'archiverBanque', 'supprimerBanque']) {
      const corps = source.split(`export async function ${nom}(`)[1]
      expect(corps, nom).toBeDefined()
      const avantPrisma = corps!.split('prisma.')[0]
      expect(avantPrisma, nom).toContain('requireGestionBanques()')
    }
  })
})

test.describe('suppression ou archivage', () => {
  test('une banque sans caution se supprime', () => {
    expect(verdictSuppressionBanque(0)).toEqual({ autorisee: true })
  })

  test('une banque qui a des cautions ne se supprime pas : elle s\'archive', () => {
    const v = verdictSuppressionBanque(3)
    expect(v.autorisee).toBe(false)
    expect(v.autorisee === false && v.message).toMatch(/archiv/i)
  })
})

test.describe('banques proposées dans le formulaire de caution', () => {
  const banques = [
    { id: 'b1', nom: 'Banque Sud', actif: true },
    { id: 'b2', nom: 'Banque Est', actif: false },
    { id: 'b3', nom: 'banque Alpha', actif: true },
  ]

  test('seules les banques actives, triées par nom', () => {
    expect(banquesProposees(banques).map((b) => b.id)).toEqual(['b3', 'b1'])
  })

  test('aucune banque active : liste vide', () => {
    expect(banquesProposees([{ id: 'b2', nom: 'Banque Est', actif: false }])).toEqual([])
  })
})

test.describe('fiche banque (validation)', () => {
  test('nom requis, espaces retirés', () => {
    expect(banqueSchema.safeParse({ nom: '   ' }).success).toBe(false)
    const r = banqueSchema.safeParse({ nom: '  Banque Sud Togo  ' })
    expect(r.success && r.data.nom).toBe('Banque Sud Togo')
  })

  test('gestionnaire facultatif ; e-mail vide accepté, e-mail invalide refusé', () => {
    expect(banqueSchema.safeParse({ nom: 'Banque Sud', gestionnaireEmail: '' }).success).toBe(true)
    expect(banqueSchema.safeParse({ nom: 'Banque Sud', gestionnaireEmail: 'pas-un-mail' }).success).toBe(false)
    expect(
      banqueSchema.safeParse({
        nom: 'Banque Sud',
        gestionnaireNom: 'Gestionnaire',
        gestionnaireTelephone: '+228 00 00 00 00',
        gestionnaireEmail: 'gestionnaire@example.com',
      }).success,
    ).toBe(true)
  })

  test('la modification exige l\'identifiant', () => {
    expect(updateBanqueSchema.safeParse({ nom: 'Banque Sud' }).success).toBe(false)
    expect(updateBanqueSchema.safeParse({ id: 'cmumsqgvf00043otvgsu7yffx', nom: 'Banque Sud' }).success).toBe(true)
  })
})
