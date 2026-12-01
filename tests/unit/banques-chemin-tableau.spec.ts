import { test, expect } from '@playwright/test'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { estDansLeDepot } from '../../scripts/banques/chemin-tableau'

// C6 : le tableau de regroupement (vrais noms) ne doit jamais être écrit dans le dépôt public (ADR 0003).
test.describe('garde « tableau hors dépôt »', () => {
  let racine: string
  let depot: string
  let ailleurs: string

  test.beforeEach(() => {
    racine = mkdtempSync(join(tmpdir(), 'chemin-tableau-'))
    depot = join(racine, 'depot')
    ailleurs = join(racine, 'ailleurs')
    mkdirSync(join(depot, '..x'), { recursive: true })
    mkdirSync(ailleurs)
    symlinkSync(depot, join(ailleurs, 'lien-vers-depot'), 'junction')
  })
  test.afterEach(() => rmSync(racine, { recursive: true, force: true }))

  test('un fichier à la racine ou dans un sous-dossier du dépôt est refusé', () => {
    expect(estDansLeDepot(join(depot, 'tableau.json'), depot)).toBe(true)
    expect(estDansLeDepot(join(depot, '..x', 'tableau.json'), depot)).toBe(true)
  })

  test('un fichier atteint par un lien ou une jonction vers le dépôt est refusé', () => {
    expect(estDansLeDepot(join(ailleurs, 'lien-vers-depot', 'tableau.json'), depot)).toBe(true)
  })

  test('un fichier hors du dépôt est accepté', () => {
    expect(estDansLeDepot(join(ailleurs, 'tableau.json'), depot)).toBe(false)
    expect(estDansLeDepot(join(racine, 'depot-voisin.json'), depot)).toBe(false)
  })

  test('un dossier parent inexistant est refusé (on ne peut pas prouver qu\'il est hors dépôt)', () => {
    expect(estDansLeDepot(join(ailleurs, 'absent', 'tableau.json'), depot)).toBe(true)
  })
})
