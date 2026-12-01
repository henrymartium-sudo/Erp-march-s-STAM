import { test, expect } from '@playwright/test'
import {
  cleNomBanque,
  proposerRegroupement,
  repartirContact,
  verifierTableau,
} from '../../lib/banques/regroupement'

// Noms fictifs : aucun vrai nom de banque dans le dépôt (ADR 0003, dépôt public).
const c = (id: string, banqueNom: string, banqueContact: string | null = null) => ({
  id,
  banqueNom,
  banqueContact,
})

test.describe('clé de regroupement d\'un nom de banque', () => {
  test('casse, accents, espaces et ponctuation ne comptent pas', () => {
    const cle = cleNomBanque('Banque Épargne du Sud')
    for (const variante of ['banque epargne du sud', '  BANQUE  ÉPARGNE DU SUD ', 'Banque-Epargne du Sud.', 'Banque Épargne du Sud\t']) {
      expect(cleNomBanque(variante), variante).toBe(cle)
    }
  })

  test('un sigle pointé ou espacé vaut le sigle collé', () => {
    expect(cleNomBanque('B.X.Y.')).toBe(cleNomBanque('BXY'))
    expect(cleNomBanque('B X Y')).toBe(cleNomBanque('bxy'))
  })

  test('des noms distincts gardent des clés distinctes', () => {
    expect(cleNomBanque('BXY')).not.toBe(cleNomBanque('BXZ'))
    expect(cleNomBanque('Banque du Nord')).not.toBe(cleNomBanque('Banque du Nord Togo'))
  })
})

test.describe('proposition de regroupement', () => {
  test('les variantes d\'une même banque forment un seul groupe', () => {
    const groupes = proposerRegroupement([
      c('1', 'Banque Épargne du Sud'),
      c('2', 'BANQUE EPARGNE DU SUD'),
      c('3', 'B.X.Y.'),
      c('4', 'Banque Épargne du Sud '),
      c('5', 'BXY'),
    ])
    expect(groupes).toHaveLength(2)
    const sud = groupes.find((g) => g.cautionIds.includes('1'))!
    expect(sud.cautionIds.sort()).toEqual(['1', '2', '4'])
    expect(sud.variantes.sort()).toEqual(['BANQUE EPARGNE DU SUD', 'Banque Épargne du Sud'])
  })

  test('des noms distincts ne sont pas fusionnés', () => {
    const groupes = proposerRegroupement([c('1', 'BXY'), c('2', 'BXZ'), c('3', 'Banque du Nord'), c('4', 'Banque du Nord Togo')])
    expect(groupes).toHaveLength(4)
  })

  test('le nom retenu est la graphie la plus fréquente, espaces nettoyés', () => {
    const g = proposerRegroupement([c('1', 'banque du nord'), c('2', ' Banque  du Nord '), c('3', 'Banque du Nord')])[0]!
    expect(g.nom).toBe('Banque du Nord')
  })

  test('le contact repris est le premier non vide, dans l\'ordre reçu', () => {
    const g = proposerRegroupement([c('1', 'BXY', null), c('2', 'BXY', '   '), c('3', 'B.X.Y', 'M. Premier'), c('4', 'bxy', 'Mme Seconde')])[0]!
    expect(g.contact).toBe('M. Premier')
  })

  test('aucun contact non vide : contact nul', () => {
    const g = proposerRegroupement([c('1', 'BXY'), c('2', 'BXY', '')])[0]!
    expect(g.contact).toBeNull()
  })

  test('les groupes sont triés par nom retenu', () => {
    const groupes = proposerRegroupement([c('1', 'Zeta Banque'), c('2', 'Alpha Banque')])
    expect(groupes.map((g) => g.nom)).toEqual(['Alpha Banque', 'Zeta Banque'])
  })
})

test.describe('répartition du contact repris sur la fiche', () => {
  test('une adresse va dans l\'e-mail, un numéro dans le téléphone, le reste dans le nom', () => {
    expect(repartirContact('gestionnaire@exemple.test')).toEqual({ gestionnaireNom: null, gestionnaireTelephone: null, gestionnaireEmail: 'gestionnaire@exemple.test' })
    expect(repartirContact('+228 90 00 00 00')).toEqual({ gestionnaireNom: null, gestionnaireTelephone: '+228 90 00 00 00', gestionnaireEmail: null })
    expect(repartirContact('M. Premier')).toEqual({ gestionnaireNom: 'M. Premier', gestionnaireTelephone: null, gestionnaireEmail: null })
    expect(repartirContact(null)).toEqual({ gestionnaireNom: null, gestionnaireTelephone: null, gestionnaireEmail: null })
  })
})

test.describe('garde avant écriture : tableau validé', () => {
  const ligne = (nom: string, cautionIds: string[], banqueExistanteId: string | null = null) => ({
    nom,
    variantes: [nom],
    cautionIds,
    banqueExistanteId,
    gestionnaireNom: null,
    gestionnaireTelephone: null,
    gestionnaireEmail: null,
  })
  const tableau = (valide: unknown, groupes: unknown[]) => ({ valide, groupes })

  test('un tableau validé qui couvre chaque caution sans banque est accepté', () => {
    const v = verifierTableau(tableau(true, [ligne('BXY', ['1', '2']), ligne('Banque du Nord', ['3'])]), ['1', '2', '3'])
    expect(v.ok).toBe(true)
  })

  test('un tableau non validé est refusé', () => {
    for (const valide of [false, undefined, 'oui', 1]) {
      const v = verifierTableau(tableau(valide, [ligne('BXY', ['1'])]), ['1'])
      expect(v.ok, String(valide)).toBe(false)
    }
  })

  test('un fichier qui n\'est pas un tableau est refusé', () => {
    for (const t of [null, 'texte', {}, { valide: true }, { valide: true, groupes: [{ nom: '' , cautionIds: ['1'] }] }]) {
      expect(verifierTableau(t, ['1']).ok, JSON.stringify(t)).toBe(false)
    }
  })

  test('une caution sans banque oubliée par le tableau est refusée', () => {
    const v = verifierTableau(tableau(true, [ligne('BXY', ['1'])]), ['1', '2'])
    expect(v.ok).toBe(false)
    expect(!v.ok && v.erreurs.join(' ')).toContain('2')
  })

  test('une caution inconnue ou déjà rattachée est refusée', () => {
    expect(verifierTableau(tableau(true, [ligne('BXY', ['1', '9'])]), ['1']).ok).toBe(false)
  })

  test('une caution placée dans deux groupes est refusée', () => {
    expect(verifierTableau(tableau(true, [ligne('BXY', ['1']), ligne('Banque du Nord', ['1'])]), ['1']).ok).toBe(false)
  })

  test('deux groupes au même nom (à la casse ou aux accents près) sont refusés', () => {
    expect(verifierTableau(tableau(true, [ligne('BXY', ['1']), ligne('B.X.Y', ['2'])]), ['1', '2']).ok).toBe(false)
  })
})

test.describe('C4 : la fiche écrite par le tableau respecte les contrôles du formulaire', () => {
  const avec = (champs: Record<string, unknown>) => ({
    valide: true,
    groupes: [{ nom: 'BXY', cautionIds: ['1'], banqueExistanteId: null, ...champs }],
  })

  test('un e-mail invalide est refusé', () => {
    expect(verifierTableau(avec({ gestionnaireEmail: 'pas-un-email' }), ['1']).ok).toBe(false)
  })

  test('un nom de banque ou de gestionnaire trop long, un téléphone trop long sont refusés', () => {
    expect(verifierTableau(avec({ nom: 'x'.repeat(201) }), ['1']).ok).toBe(false)
    expect(verifierTableau(avec({ gestionnaireNom: 'x'.repeat(201) }), ['1']).ok).toBe(false)
    expect(verifierTableau(avec({ gestionnaireTelephone: '9'.repeat(51) }), ['1']).ok).toBe(false)
  })

  test('les groupes acceptés sont renvoyés tels que relus', () => {
    const v = verifierTableau(avec({ gestionnaireEmail: 'gestionnaire@exemple.test', gestionnaireTelephone: '+228 90 00 00 00' }), ['1'])
    expect(v.ok && v.groupes).toEqual([
      expect.objectContaining({ nom: 'BXY', cautionIds: ['1'], gestionnaireEmail: 'gestionnaire@exemple.test', gestionnaireTelephone: '+228 90 00 00 00' }),
    ])
  })

  test('le même tableau, non validé, est refusé (la garde « valide » est seule en cause)', () => {
    const t = avec({})
    expect(verifierTableau(t, ['1']).ok).toBe(true)
    expect(verifierTableau({ ...t, valide: false }, ['1']).ok).toBe(false)
  })
})
