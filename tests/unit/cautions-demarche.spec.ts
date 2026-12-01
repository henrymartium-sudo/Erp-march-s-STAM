import { test, expect } from '@playwright/test'
import type { StatutCaution, TypeDemarche } from '@prisma/client'
import {
  actionProposee, demarcheEnAttente, reponseBanqueSaisie, SEUIL_RELANCE_JOURS, type CautionRegles,
} from '../../lib/cautions/regles'
import { estLigneATraiter, syntheseBanque, libelleAction, type CautionBanque } from '../../lib/cautions/banque'
import { construireATraiter, type CautionEcheances } from '../../lib/tableau-de-bord/a-traiter'

const AUJ = new Date('2026-12-01T10:00:00Z')
/** Date à J+n (n négatif = passé). */
const J = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 9))

let n = 0
function caution(p: Partial<CautionBanque>): CautionBanque {
  n += 1
  return {
    id: p.id ?? `c${n}`, reference: p.reference ?? `C-${n}`, type: p.type ?? 'BONNE_EXECUTION',
    statut: p.statut ?? 'ACTIVE', montant: p.montant ?? 100, dateEcheance: p.dateEcheance ?? J(10),
    banqueId: 'b1',
    opportunite: p.opportunite === undefined ? null : p.opportunite,
    marche: p.marche === undefined ? { statut: 'EN_EXECUTION', garantiesLiberees: null } : p.marche,
    demarcheType: p.demarcheType === undefined ? null : p.demarcheType,
    demarcheDate: p.demarcheDate === undefined ? null : p.demarcheDate,
  }
}
const demarche = (type: TypeDemarche = 'PROROGATION') => ({ demarcheType: type, demarcheDate: J(-2) })
const MARCHE_CLOS = { statut: 'CLOTURE' as const, garantiesLiberees: true }

/** Même caution, au format du tableau de bord. */
const versEcheances = (c: CautionBanque): CautionEcheances => ({
  ...c,
  opportunite: c.opportunite ? { id: 'o1', ...c.opportunite } : null,
  marche: c.marche ? { id: 'm1', numero: 'M-1', ...c.marche } : null,
})

// Échéances : avant le seuil de relance, au seuil, échue ; marché en cours (prorogation) ou clos (mainlevée).
const ECHEANCES = [40, 20, SEUIL_RELANCE_JOURS + 1, SEUIL_RELANCE_JOURS, 3, 0, -5]
const CAS: CautionBanque[] = ECHEANCES.flatMap((j) => [
  caution({ dateEcheance: J(j) }),
  caution({ dateEcheance: J(j), ...demarche('PROROGATION') }),
  caution({ dateEcheance: J(j), marche: MARCHE_CLOS }),
  caution({ dateEcheance: J(j), marche: MARCHE_CLOS, ...demarche('MAINLEVEE') }),
  caution({ dateEcheance: J(j), statut: 'EXPIREE', marche: MARCHE_CLOS, ...demarche('MAINLEVEE') }),
])

test.describe('démarche en attente', () => {
  test('une démarche notée sort la caution des actions à mener', () => {
    const c = caution({ dateEcheance: J(20), ...demarche() })
    expect(actionProposee(c, AUJ)).toEqual({ type: 'en-attente', demarche: 'PROROGATION', depuis: J(-2) })
    expect(estLigneATraiter(c, AUJ)).toBe(false)
    expect(actionProposee(caution({ dateEcheance: J(20) }), AUJ).type).toBe('prorogation')
  })

  test('relance à 7 jours de l\'échéance : l\'action revient', () => {
    const avant = caution({ dateEcheance: J(SEUIL_RELANCE_JOURS + 1), ...demarche() })
    const au = caution({ dateEcheance: J(SEUIL_RELANCE_JOURS), ...demarche() })
    const echue = caution({ dateEcheance: J(-1), marche: MARCHE_CLOS, ...demarche('MAINLEVEE') })
    expect(demarcheEnAttente(avant, AUJ)).toBe(true)
    expect(demarcheEnAttente(au, AUJ)).toBe(false)
    expect(actionProposee(au, AUJ)).toEqual({ type: 'prorogation', urgente: false })
    expect(estLigneATraiter(au, AUJ)).toBe(true)
    expect(actionProposee(echue, AUJ)).toEqual({ type: 'mainlevee', garantiesEnAttente: false, statutACorriger: true })
  })

  test('seuil de relance = constante existante (7 jours)', () => {
    expect(SEUIL_RELANCE_JOURS).toBe(7)
  })

  test('l\'appel et l\'absence de rattachement priment sur la démarche', () => {
    expect(actionProposee(caution({ statut: 'APPELEE', dateEcheance: J(40), ...demarche() }), AUJ).type).toBe('suivi-appel')
    expect(actionProposee(caution({ marche: null, dateEcheance: J(40), ...demarche() }), AUJ).type).toBe('a-rattacher')
  })

  test('à mener et en attente disjoints', () => {
    for (const c of CAS) {
      expect(Number(estLigneATraiter(c, AUJ)) + Number(demarcheEnAttente(c, AUJ)), `${c.reference}`).toBeLessThanOrEqual(1)
    }
    const s = syntheseBanque(CAS, AUJ)
    expect(s.enAttente).toBe(CAS.filter((c) => demarcheEnAttente(c, AUJ)).length)
    expect(s.enAttente).toBeGreaterThan(0)
    expect(s.actionsAMener + s.enAttente).toBeLessThanOrEqual(CAS.length)
  })

  test('action identique tableau de bord / rapport, démarches comprises', () => {
    const lignes = construireATraiter({ opportunites: [], marches: [], cautions: CAS.map(versEcheances), factures: [] }, AUJ).lignes
    const dansATraiter = new Set(lignes.map((l) => l.id.split(':')[1]))
    for (const c of CAS) expect(dansATraiter.has(c.id), `${c.reference}`).toBe(estLigneATraiter(c, AUJ))
    expect(syntheseBanque(CAS, AUJ).actionsAMener).toBe(lignes.length)
  })

  test('libellé « en attente de la banque »', () => {
    expect(libelleAction({ type: 'en-attente', demarche: 'PROROGATION', depuis: J(-2) })).toBe('En attente de la banque (prorogation)')
    expect(libelleAction({ type: 'en-attente', demarche: 'MAINLEVEE', depuis: J(-2) })).toBe('En attente de la banque (mainlevée)')
  })
})

test.describe('effacement de la démarche par la réponse saisie', () => {
  const avant = { statut: 'ACTIVE' as StatutCaution, dateEcheance: J(20) }

  test('nouvelle échéance ou changement de statut = réponse saisie', () => {
    expect(reponseBanqueSaisie(avant, { dateEcheance: J(120) })).toBe(true)
    expect(reponseBanqueSaisie(avant, { statut: 'LIBEREE' })).toBe(true)
    expect(reponseBanqueSaisie(avant, { statut: 'APPELEE', dateEcheance: J(20) })).toBe(true)
  })

  test('mêmes valeurs ou champs absents (formulaire complet sans changement) : rien à effacer', () => {
    expect(reponseBanqueSaisie(avant, {})).toBe(false)
    expect(reponseBanqueSaisie(avant, { statut: 'ACTIVE', dateEcheance: new Date(J(20).getTime()) })).toBe(false)
    // Le formulaire renvoie la date du jour sans l'heure : même jour = même échéance.
    expect(reponseBanqueSaisie(avant, { dateEcheance: new Date('2026-12-21') })).toBe(false)
  })
})

test('toute action serveur qui écrit statut ou échéance efface la démarche', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync('lib/actions/cautions.ts', 'utf8')
  // Écrivains de statut/échéance : formulaire complet (updateCaution) et boutons rapides.
  for (const f of ['updateCaution', 'marquerCautionLiberee', 'saisirNouvelleEcheance']) {
    const debut = source.indexOf(`export async function ${f}(`)
    expect(debut, f).toBeGreaterThan(-1)
    const corps = source.slice(debut, source.indexOf('\nexport ', debut + 1))
    expect(corps, f).toMatch(/reponseBanqueSaisie|enregistrerReponseBanque/)
  }
  const helper = source.indexOf('async function enregistrerReponseBanque(')
  expect(helper).toBeGreaterThan(-1)
  expect(source.slice(helper, source.indexOf('\n}\n', helper))).toContain('reponseBanqueSaisie')
})

// Garde-fou de type : les règles exigent les champs de démarche (un chargeur qui les oublie ne compile pas).
const _champs: (keyof CautionRegles)[] = ['demarcheType', 'demarcheDate']
void _champs
