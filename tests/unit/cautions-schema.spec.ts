import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { liberationAutorisee } from '../../lib/cautions/regles'
import { createCautionSchema, createCautionServerSchema, updateCautionServerSchema } from '../../lib/validations/caution'

const OPPORTUNITE_ID = 'cmumsqgvf00043otvgsu7yffx'
const BANQUE_ID = 'cmumsqgvf00053otvgsu7yffy'

const base = {
  reference: 'CAU-TEST-001',
  type: 'SOUMISSION' as const,
  montant: 1500000,
  dateEmission: new Date('2026-10-01'),
  dateEcheance: new Date('2027-02-01'),
  statut: 'LIBEREE' as const,
  banqueId: BANQUE_ID,
}

test.describe('banque de la caution', () => {
  const active = { ...base, statut: 'ACTIVE' as const }

  test('la banque se choisit dans la liste : obligatoire à la création', () => {
    const { banqueId: _b, ...sansBanque } = active
    expect(createCautionSchema.safeParse(sansBanque).success).toBe(false)
    expect(createCautionServerSchema.safeParse(sansBanque).success).toBe(false)
    expect(createCautionServerSchema.safeParse({ ...active, banqueId: '' }).success).toBe(false)
    expect(createCautionServerSchema.safeParse(active).success).toBe(true)
  })

  test('le nom libre n\'est plus une entrée : il est recopié de la banque choisie', () => {
    const r = createCautionServerSchema.safeParse({ ...active, banqueNom: 'Saisie libre' })
    expect(r.success && 'banqueNom' in r.data).toBe(false)
  })

  test('en modification, la banque reste facultative', () => {
    const dates = { dateEmission: base.dateEmission, dateEcheance: base.dateEcheance }
    expect(updateCautionServerSchema.safeParse({ id: OPPORTUNITE_ID, ...dates, montant: 10 }).success).toBe(true)
    expect(updateCautionServerSchema.safeParse({ id: OPPORTUNITE_ID, ...dates, banqueId: BANQUE_ID }).success).toBe(true)
  })
})

test.describe('caution de soumission libérée', () => {
  test('refusée sans rattachement (règle historique des marchés)', () => {
    const r = createCautionSchema.safeParse(base)
    expect(r.success).toBe(false)
  })

  test('acceptée quand elle est rattachée à une opportunité', () => {
    const r = createCautionSchema.safeParse({ ...base, opportuniteId: OPPORTUNITE_ID })
    expect(r.success).toBe(true)
  })

  test('toujours refusée pour une caution de marché (lien d\'opportunité vide)', () => {
    const r = createCautionSchema.safeParse({ ...base, opportuniteId: '', marcheId: OPPORTUNITE_ID })
    expect(r.success).toBe(false)
  })

  test('un statut actif reste accepté dans tous les cas', () => {
    expect(createCautionSchema.safeParse({ ...base, statut: 'ACTIVE' }).success).toBe(true)
    expect(createCautionSchema.safeParse({ ...base, statut: 'ACTIVE', opportuniteId: OPPORTUNITE_ID }).success).toBe(true)
  })
})

test.describe('libération d\'une caution de soumission : une seule règle (C1, Abel, 2026-12-01)', () => {
  test('règle : soumission libérable seulement rattachée à une opportunité ; autres types toujours', () => {
    expect(liberationAutorisee({ type: 'SOUMISSION', opportuniteId: OPPORTUNITE_ID })).toBe(true)
    expect(liberationAutorisee({ type: 'SOUMISSION', opportuniteId: null })).toBe(false)
    expect(liberationAutorisee({ type: 'SOUMISSION', opportuniteId: '' })).toBe(false)
    expect(liberationAutorisee({ type: 'BONNE_EXECUTION', opportuniteId: null })).toBe(true)
  })

  test('création côté serveur : même règle que le formulaire', () => {
    expect(createCautionServerSchema.safeParse({ ...base, opportuniteId: OPPORTUNITE_ID }).success).toBe(true)
    expect(createCautionServerSchema.safeParse(base).success).toBe(false)
    expect(createCautionServerSchema.safeParse({ ...base, opportuniteId: '', marcheId: OPPORTUNITE_ID }).success).toBe(false)
  })

  test('les écrivains du statut « libérée » appellent la règle', () => {
    const actions = readFileSync(join(process.cwd(), 'lib/actions/cautions.ts'), 'utf8')
    const marquer = actions.slice(actions.indexOf('export async function marquerCautionLiberee'))
    expect(marquer.slice(0, marquer.indexOf('\n}\n'))).toContain('liberationAutorisee(')
    const maj = actions.slice(actions.indexOf('export async function updateCaution'))
    expect(maj.slice(0, maj.indexOf('\n}\n'))).toContain('liberationAutorisee(')
  })
})
