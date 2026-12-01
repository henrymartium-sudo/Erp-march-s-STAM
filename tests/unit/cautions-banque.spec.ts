import { test, expect } from '@playwright/test'
import type { StatutCaution } from '@prisma/client'
import { construireATraiter, type CautionEcheances } from '../../lib/tableau-de-bord/a-traiter'
import {
  syntheseBanque, cautionsListees, ordonnerCautions, estLigneATraiter, encoursBanque, appeleesBanque,
  type CautionBanque,
} from '../../lib/cautions/banque'
import { actionProposee } from '../../lib/cautions/regles'
import { lireOngletCautions, peutVoirParBanque } from '../../lib/cautions/onglets'

const AUJ = new Date('2026-12-01T10:00:00Z')
/** Date à J+n (n négatif = passé). */
const J = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 9))

let n = 0
function caution(p: Partial<CautionBanque>): CautionBanque {
  n += 1
  return {
    id: p.id ?? `c${n}`, reference: p.reference ?? `C-${n}`, type: p.type ?? 'BONNE_EXECUTION',
    statut: p.statut ?? 'ACTIVE', montant: p.montant ?? 100, dateEcheance: p.dateEcheance ?? J(10),
    banqueId: p.banqueId === undefined ? 'b1' : p.banqueId,
    opportunite: p.opportunite === undefined ? null : p.opportunite,
    marche: p.marche === undefined ? { statut: 'EN_EXECUTION', garantiesLiberees: null } : p.marche,
    demarcheType: p.demarcheType === undefined ? null : p.demarcheType,
    demarcheDate: p.demarcheDate === undefined ? null : p.demarcheDate,
  }
}

const MARCHE_CLOS = { statut: 'CLOTURE' as const, garantiesLiberees: true }

test.describe('encours et cautions appelées d\'une banque', () => {
  const cs = [
    caution({ statut: 'ACTIVE', montant: 100, dateEcheance: J(40) }),
    caution({ statut: 'ACTIVE', montant: 50, dateEcheance: J(-3) }),
    caution({ statut: 'EXPIREE', montant: 30, dateEcheance: J(-20) }),
    caution({ statut: 'APPELEE', montant: 70 }),
    caution({ statut: 'LIBEREE', montant: 1000 }),
  ]

  test('encours = actives + expirées, dont échues', () => {
    expect(encoursBanque(cs, AUJ)).toEqual({ montant: 180, montantEchu: 80, nombre: 3 })
  })

  test('appelées à part', () => {
    expect(appeleesBanque(cs)).toEqual({ montant: 70, nombre: 1 })
  })

  test('encours et appelées disjoints', () => {
    const statuts: StatutCaution[] = ['ACTIVE', 'EXPIREE', 'APPELEE', 'LIBEREE']
    for (const statut of statuts) {
      const c = [caution({ statut, montant: 10 })]
      const dans = (encoursBanque(c, AUJ).nombre > 0 ? 1 : 0) + (appeleesBanque(c).nombre > 0 ? 1 : 0)
      expect(dans, statut).toBe(statut === 'LIBEREE' ? 0 : 1)
    }
  })

  test('cautions actives = statut ACTIVE seulement', () => {
    expect(syntheseBanque(cs, AUJ).actives).toBe(2)
  })
})

test.describe('actions cartes = lignes caution À traiter', () => {
  // Échantillon couvrant chaque branche de l'action proposée, dans et hors de l'horizon de 30 jours.
  const echantillon: CautionBanque[] = [
    caution({ banqueId: 'b1', dateEcheance: J(5) }), // prorogation
    caution({ banqueId: 'b1', dateEcheance: J(-2) }), // prorogation urgente
    caution({ banqueId: 'b1', dateEcheance: J(90) }), // aucune
    caution({ banqueId: 'b2', marche: MARCHE_CLOS, dateEcheance: J(20) }), // mainlevée sous 30 j
    caution({ banqueId: 'b2', marche: MARCHE_CLOS, dateEcheance: J(120) }), // mainlevée lointaine : hors « À traiter »
    caution({ banqueId: 'b2', marche: MARCHE_CLOS, dateEcheance: J(-10) }), // mainlevée, statut à corriger
    caution({ banqueId: 'b3', marche: { statut: 'EXECUTE_ATTENTE_GARANTIES', garantiesLiberees: false }, dateEcheance: J(25) }),
    caution({ banqueId: 'b3', marche: null, opportunite: null, dateEcheance: J(3) }), // à rattacher
    caution({ banqueId: 'b3', statut: 'APPELEE' }), // suivi de l'appel
    caution({ banqueId: 'b3', statut: 'EXPIREE', marche: MARCHE_CLOS, dateEcheance: J(-5) }), // expirée, plus nécessaire : mainlevée
    caution({ banqueId: 'b1', opportunite: { statut: 'GO' }, marche: null, dateEcheance: J(15) }), // offre en cours : prorogation
  ]

  test('la somme des cartes égale le nombre de lignes caution de « À traiter »', () => {
    const sources: CautionEcheances[] = echantillon
      .filter((c) => c.statut === 'ACTIVE' || c.statut === 'EXPIREE')
      .map((c) => ({
        id: c.id, reference: c.reference, type: c.type, statut: c.statut, montant: c.montant, dateEcheance: c.dateEcheance,
        opportunite: c.opportunite ? { id: `o-${c.id}`, statut: c.opportunite.statut } : null,
        marche: c.marche ? { id: `m-${c.id}`, numero: 'M', ...c.marche } : null,
        demarcheType: c.demarcheType, demarcheDate: c.demarcheDate,
      }))
    const aTraiter = construireATraiter({ opportunites: [], marches: [], cautions: sources, factures: [] }, AUJ)
    const lignesCaution = aTraiter.lignes.filter((l) => ['CAUTION_A_PROROGER', 'CAUTION_A_LIBERER', 'GARANTIES_A_LIBERER'].includes(l.nature))

    const somme = ['b1', 'b2', 'b3']
      .map((b) => syntheseBanque(echantillon.filter((c) => c.banqueId === b), AUJ).actionsAMener)
      .reduce((a, x) => a + x, 0)
    expect(somme).toBe(lignesCaution.length)
    expect(new Set(lignesCaution.map((l) => l.id.split(':')[1]))).toEqual(
      new Set(echantillon.filter((c) => estLigneATraiter(c, AUJ)).map((c) => c.id)),
    )
  })

  test('appelées et à rattacher : comptées à part, pas dans les actions à mener', () => {
    const s = syntheseBanque(echantillon.filter((c) => c.banqueId === 'b3'), AUJ)
    expect(s.actionsAMener).toBe(2)
    expect(s.appelees.nombre).toBe(1)
    expect(s.aRattacher).toBe(1)
  })
})

test.describe('liste des cautions d\'une banque', () => {
  test('les cautions libérées sont exclues', () => {
    const cs = [caution({ statut: 'LIBEREE' }), caution({ statut: 'ACTIVE' }), caution({ statut: 'APPELEE' })]
    expect(cautionsListees(cs).map((c) => c.statut)).toEqual(['ACTIVE', 'APPELEE'])
  })

  test('ordre : appelées, prorogations urgentes, statuts à corriger, à rattacher, puis échéance', () => {
    const lointaine = caution({ reference: 'lointaine', dateEcheance: J(200) })
    const proche = caution({ reference: 'proche', dateEcheance: J(6) })
    const rattacher = caution({ reference: 'rattacher', marche: null, dateEcheance: J(300) })
    const corriger = caution({ reference: 'corriger', marche: MARCHE_CLOS, dateEcheance: J(-1) })
    const urgente = caution({ reference: 'urgente', dateEcheance: J(-4) })
    const appelee = caution({ reference: 'appelee', statut: 'APPELEE', dateEcheance: J(400) })
    const ordre = ordonnerCautions([lointaine, proche, rattacher, corriger, urgente, appelee], AUJ)
    expect(ordre.map((l) => l.caution.reference)).toEqual(['appelee', 'urgente', 'corriger', 'rattacher', 'proche', 'lointaine'])
  })

  test('chaque ligne porte l\'action proposée du module unique', () => {
    const cs = [caution({ dateEcheance: J(5) }), caution({ marche: MARCHE_CLOS })]
    for (const l of ordonnerCautions(cs, AUJ)) expect(l.action).toEqual(actionProposee(l.caution, AUJ))
  })
})

test.describe('onglets de la page Cautions', () => {
  test('valeur absente ou inconnue : Liste', () => {
    expect(lireOngletCautions(undefined)).toBe('liste')
    expect(lireOngletCautions('autre')).toBe('liste')
    expect(lireOngletCautions('par-banque')).toBe('par-banque')
  })

  test('« Par banque » réservé à ADMIN et AVANCE', () => {
    expect(peutVoirParBanque('ADMIN')).toBe(true)
    expect(peutVoirParBanque('AVANCE')).toBe(true)
    for (const r of ['EXPLOITATION', 'VISITEUR', '', undefined, null]) expect(peutVoirParBanque(r), String(r)).toBe(false)
  })
})
