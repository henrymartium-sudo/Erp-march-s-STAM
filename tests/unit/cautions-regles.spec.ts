import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { StatutCaution } from '@prisma/client'
import {
  actionProposee, cautionEncoreNecessaire, estCautionActive, estNonSoldee, estSoldee,
  STATUT_CAUTION_ACTIVE, STATUTS_CAUTION_NON_SOLDEE, STATUTS_CAUTION_SOLDEE,
  SEUIL_PROROGATION_JOURS, SEUIL_RELANCE_JOURS, type CautionRegles,
} from '../../lib/cautions/regles'
import { ALERTE_CAUTION_SEUILS, STATUT_CAUTION_OPTIONS } from '../../lib/constants/caution'

const AUJ = new Date('2026-12-01T10:00:00Z')
const J = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 9))

function caution(p: Partial<CautionRegles>): CautionRegles {
  return {
    type: p.type ?? 'BONNE_EXECUTION', statut: p.statut ?? 'ACTIVE', dateEcheance: p.dateEcheance ?? J(10),
    opportunite: p.opportunite === undefined ? null : p.opportunite,
    marche: p.marche === undefined ? { statut: 'EN_EXECUTION', garantiesLiberees: null } : p.marche,
    demarcheType: p.demarcheType === undefined ? null : p.demarcheType,
    demarcheDate: p.demarcheDate === undefined ? null : p.demarcheDate,
  }
}
const marcheTermine = { statut: 'CLOTURE' as const, garantiesLiberees: true }
const enAttenteGaranties = { statut: 'EXECUTE_ATTENTE_GARANTIES' as const, garantiesLiberees: false }

test('exhaustivité des groupes de statuts caution', () => {
  const tous = STATUT_CAUTION_OPTIONS.map((o) => o.value as StatutCaution)
  for (const s of tous) {
    expect(Number(STATUTS_CAUTION_NON_SOLDEE.includes(s)) + Number(STATUTS_CAUTION_SOLDEE.includes(s))).toBe(1)
    expect(estNonSoldee(s)).toBe(!estSoldee(s))
  }
  expect([...STATUTS_CAUTION_NON_SOLDEE, ...STATUTS_CAUTION_SOLDEE].sort()).toEqual([...tous].sort())
  expect([...STATUTS_CAUTION_NON_SOLDEE].sort()).toEqual(['ACTIVE', 'EXPIREE'])
})

test('caution active : seul le statut ACTIVE', () => {
  expect(STATUT_CAUTION_ACTIVE).toBe('ACTIVE')
  expect(['ACTIVE', 'EXPIREE', 'LIBEREE', 'APPELEE'].filter((s) => estCautionActive(s as StatutCaution))).toEqual(['ACTIVE'])
})

test('caution active, définition unique : aucun consommateur ne réécrit le littéral', () => {
  const consommateurs = [
    'app/(dashboard)/cautions/page.tsx', 'lib/actions/analytics.ts', 'lib/actions/exports.ts',
    'components/marches/marche-cautions-section.tsx', 'components/opportunites/cautions-section.tsx',
    'lib/actions/statuts.ts', 'lib/utils/filters.ts', 'lib/actions/alertes.ts', 'lib/actions/alertes-manuelles.ts',
    'lib/alertes/engine/cron-processor.ts', 'lib/actions/cautions.ts', 'lib/actions/tableau-de-bord.ts',
    'lib/tableau-de-bord/a-traiter.ts', 'lib/tableau-de-bord/voyants.ts',
  ]
  for (const f of consommateurs) {
    const source = readFileSync(join(process.cwd(), f), 'utf8')
    expect(source, f).not.toMatch(/statut\s*(?:===?|!==?|:)\s*['"]ACTIVE['"]/)
    expect(source, f).not.toMatch(/['"](ACTIVE|EXPIREE|LIBEREE|APPELEE)['"]\s*,\s*['"](ACTIVE|EXPIREE|LIBEREE|APPELEE)['"]/)
    expect(source, f).toContain('@/lib/cautions/regles')
  }
})

test('seuils caution uniques', () => {
  expect(SEUIL_PROROGATION_JOURS).toBe(ALERTE_CAUTION_SEUILS.ATTENTION)
  expect(SEUIL_RELANCE_JOURS).toBe(ALERTE_CAUTION_SEUILS.CRITIQUE)
})

test('caution encore nécessaire : offre en cours, ou marché ni terminé ni libéré ; sans rattachement : non', () => {
  expect(cautionEncoreNecessaire(caution({}))).toBe(true)
  expect(cautionEncoreNecessaire(caution({ marche: marcheTermine }))).toBe(false)
  expect(cautionEncoreNecessaire(caution({ marche: { statut: 'EN_EXECUTION', garantiesLiberees: true } }))).toBe(false)
  expect(cautionEncoreNecessaire(caution({ marche: null, opportunite: { statut: 'GO' } }))).toBe(true)
  expect(cautionEncoreNecessaire(caution({ marche: null, opportunite: { statut: 'PERDUE' } }))).toBe(false)
  expect(cautionEncoreNecessaire(caution({ marche: null }))).toBe(false)
})

test('action proposée — sans rattachement : à rattacher, aucune démarche', () => {
  expect(actionProposee(caution({ marche: null }), AUJ)).toEqual({ type: 'a-rattacher' })
  expect(actionProposee(caution({ marche: null, statut: 'EXPIREE', dateEcheance: J(-3) }), AUJ)).toEqual({ type: 'a-rattacher' })
  expect(actionProposee(caution({ marche: null, statut: 'LIBEREE' }), AUJ)).toEqual({ type: 'aucune' })
})

test('action proposée — marché exécuté en attente des garanties, non libérées : mainlevée', () => {
  expect(actionProposee(caution({ marche: enAttenteGaranties, dateEcheance: J(200) }), AUJ))
    .toEqual({ type: 'mainlevee', garantiesEnAttente: true, statutACorriger: false })
  // Expirée en base, mais toujours ouverte chez la banque jusqu'à la mainlevée (Abel, 2026-12-01)
  expect(actionProposee(caution({ marche: enAttenteGaranties, statut: 'EXPIREE', dateEcheance: J(-5) }), AUJ))
    .toEqual({ type: 'mainlevee', garantiesEnAttente: true, statutACorriger: false })
})

test('action proposée — encore nécessaire, échéance à 30 jours ou moins : prorogation ; échue : urgente', () => {
  expect(actionProposee(caution({ dateEcheance: J(30) }), AUJ)).toEqual({ type: 'prorogation', urgente: false })
  expect(actionProposee(caution({ dateEcheance: J(0) }), AUJ)).toEqual({ type: 'prorogation', urgente: false })
  expect(actionProposee(caution({ dateEcheance: J(-1) }), AUJ)).toEqual({ type: 'prorogation', urgente: true })
  expect(actionProposee(caution({ statut: 'EXPIREE', dateEcheance: J(-1) }), AUJ)).toEqual({ type: 'prorogation', urgente: true })
  expect(actionProposee(caution({ dateEcheance: J(31) }), AUJ)).toEqual({ type: 'aucune' })
})

test('action proposée — plus nécessaire : mainlevée (active ou expirée) ; active échue : statut à corriger en plus', () => {
  expect(actionProposee(caution({ marche: marcheTermine, dateEcheance: J(200) }), AUJ))
    .toEqual({ type: 'mainlevee', garantiesEnAttente: false, statutACorriger: false })
  expect(actionProposee(caution({ marche: marcheTermine, dateEcheance: J(-5) }), AUJ))
    .toEqual({ type: 'mainlevee', garantiesEnAttente: false, statutACorriger: true })
  expect(actionProposee(caution({ marche: null, opportunite: { statut: 'PERDUE' }, type: 'SOUMISSION' }), AUJ))
    .toEqual({ type: 'mainlevee', garantiesEnAttente: false, statutACorriger: false })
  expect(actionProposee(caution({ marche: marcheTermine, statut: 'EXPIREE', dateEcheance: J(-5) }), AUJ))
    .toEqual({ type: 'mainlevee', garantiesEnAttente: false, statutACorriger: false })
})

test('action proposée — appelée : suivi de l’appel ; libérée : aucune', () => {
  expect(actionProposee(caution({ statut: 'APPELEE' }), AUJ)).toEqual({ type: 'suivi-appel' })
  expect(actionProposee(caution({ statut: 'APPELEE', marche: null }), AUJ)).toEqual({ type: 'suivi-appel' })
  expect(actionProposee(caution({ statut: 'LIBEREE', dateEcheance: J(-5) }), AUJ)).toEqual({ type: 'aucune' })
})
