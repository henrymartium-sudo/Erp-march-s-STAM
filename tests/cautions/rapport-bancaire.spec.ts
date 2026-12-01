import { test, expect, type Page } from '@playwright/test'
import ExcelJS from 'exceljs'
import { readFileSync } from 'node:fs'
import { login, TEST_USERS } from '../helpers/auth'
import { requeteLocale } from '../helpers/base-locale'

/**
 * Parcours de bout en bout du rapport bancaire (spec, « Décisions de test », niveau 3) :
 * onglet « Par banque », ouverture d'une banque, rapport gestionnaire dont le total égale l'encours, refus VISITEUR.
 * Données semées « [E2E-RB] » sur la base de test locale seulement (garde d'hôte de requeteLocale), supprimées avant et après.
 */

const P = '[E2E-RB]'
const BANQUE_ID = 'ce2erbbanque0000000000000'
const BANQUE = `${P} Banque du parcours`
const NAV = { timeout: 180_000 }
const J = (n: number) => new Date(Date.now() + n * 86_400_000)

async function nettoyer() {
  await requeteLocale(`DELETE FROM audit_logs WHERE "entityId" LIKE 'ce2erb%'`)
  await requeteLocale(`DELETE FROM cautions WHERE reference LIKE $1`, [`${P}%`])
  await requeteLocale(`DELETE FROM banques WHERE nom LIKE $1`, [`${P}%`])
}

async function semer() {
  await nettoyer()
  const [user] = await requeteLocale<{ id: string }>(`SELECT id FROM users WHERE email = $1`, [TEST_USERS.admin.email])
  const [marche] = await requeteLocale<{ id: string }>(`SELECT id FROM marches WHERE statut = 'EN_EXECUTION' LIMIT 1`)
  if (!user || !marche) throw new Error('Semis impossible : compte admin ou marché en exécution absent de la base de test')

  await requeteLocale(
    `INSERT INTO banques (id, nom, "gestionnaireNom", actif, "updatedAt") VALUES ($1, $2, 'Gestionnaire E2E', true, now())`,
    [BANQUE_ID, BANQUE],
  )
  const cautions: [string, string, number, Date][] = [
    ['01', 'ACTIVE', 1_000_000, J(12)], // prorogation ; refus d'une échéance passée (C3)
    ['02', 'ACTIVE', 500_000, J(-3)], // échue ; démarche notée puis effacée (C3)
    ['03', 'APPELEE', 700_000, J(-30)], // hors encours
    ['04', 'LIBEREE', 9_000_000, J(-60)], // absente
  ]
  for (const [n, statut, montant, echeance] of cautions) {
    await requeteLocale(
      `INSERT INTO cautions (id, reference, type, montant, "dateEmission", "dateEcheance", statut, "banqueNom", "banqueId", "marcheId", "userId", "updatedAt")
       VALUES ($1, $2, 'BONNE_EXECUTION', $3, now() - interval '200 days', $4, $5::"StatutCaution", $6, $7, $8, $9, now())`,
      [`ce2erbcaution${n}000000000000`, `${P} C-${n}`, montant, echeance, statut, BANQUE, BANQUE_ID, marche.id, user.id],
    )
  }
}

async function telecharger(page: Page, choix: string): Promise<Buffer> {
  await page.getByRole('button', { name: 'Exporter' }).click()
  const attente = page.waitForEvent('download', NAV)
  await page.getByRole('menuitem', { name: new RegExp(choix) }).click()
  const fichier = await (await attente).path()
  return readFileSync(fichier)
}

async function lignesExcel(buf: Buffer): Promise<unknown[][]> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buf as unknown as ArrayBuffer)
  const lignes: unknown[][] = []
  wb.worksheets[0]!.eachRow((row) => lignes.push((row.values as unknown[]).slice(1)))
  return lignes
}

test.describe('Rapport bancaire — parcours', () => {
  test.describe.configure({ mode: 'serial', timeout: 600_000 })
  // Machine de 4 Go : hydratation et première compilation lentes (délais du projet, 180 s).
  test.use({ actionTimeout: 180_000, navigationTimeout: 180_000 })
  test.beforeAll(semer)
  test.afterAll(nettoyer)

  test('ADMIN : onglet, banque, exports ; total du rapport = encours de la carte', async ({ page }) => {
    await login(page, TEST_USERS.admin)
    await page.goto('/cautions', NAV)
    await page.getByRole('tab', { name: 'Par banque' }).click()
    await page.waitForURL(/onglet=par-banque/, NAV)

    const carte = page.locator('li', { has: page.getByRole('link', { name: BANQUE }) })
    await expect(carte).toContainText(/1\s?500\s?000/, NAV)
    await carte.getByRole('link', { name: BANQUE }).click()
    await page.waitForURL(/banque=/, NAV)
    await expect(page.getByRole('list', { name: `Cautions de ${BANQUE}` }).locator('> li')).toHaveCount(3)

    // Rapport gestionnaire Excel : pied = encours de la carte, appelées à part, rien d'interne.
    const lignes = await lignesExcel(await telecharger(page, 'Rapport gestionnaire \\(Excel\\)'))
    const texte = lignes.map((l) => l.join('|')).join('\n')
    expect(texte).toContain(`Banque : ${BANQUE}`)
    expect(texte).toContain('Gestionnaire de compte : Gestionnaire E2E')
    expect(texte).toContain('Cautions appelées')
    expect(texte).not.toContain(`${P} C-04`)
    expect(texte).not.toMatch(/manquante|Action proposée|Statut/i)
    expect(lignes.find((l) => l[0] === 'Encours total (FCFA)')?.[1]).toBe(1_500_000)

    // Rapport gestionnaire PDF.
    const pdf = await telecharger(page, 'Rapport gestionnaire \\(PDF\\)')
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF')

    // Tableau de travail interne : colonnes internes présentes.
    const travail = (await lignesExcel(await telecharger(page, 'Tableau de travail'))).map((l) => l.join('|')).join('\n')
    expect(travail).toMatch(/Pièce manquante/)
    expect(travail).toMatch(/Action proposée/)
  })

  test('démarche notée puis effacée par le formulaire complet ; refus échéance passée et caution soldée', async ({ page }) => {
    // C-02 (échue) : démarche puis « Expirée » par le formulaire ; C-01 (à J+12) : refus d'une échéance passée.
    const idDemarche = 'ce2erbcaution02000000000000'
    const idEcheance = 'ce2erbcaution01000000000000'
    const ligne = async (id: string) => (await requeteLocale<{ demarcheType: string | null; dateEcheance: Date; statut: string }>(
      `SELECT "demarcheType", "dateEcheance", statut FROM cautions WHERE id = $1`, [id]))[0]!
    await login(page, TEST_USERS.admin)
    await page.goto(`/cautions?onglet=par-banque&banque=${BANQUE_ID}`, NAV)

    // Démarche notée depuis la ligne.
    await page.getByRole('button', { name: `Corriger la caution ${P} C-02` }).click()
    await page.getByRole('menuitem', { name: 'Démarche lancée le…' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
    await expect.poll(async () => (await ligne(idDemarche)).demarcheType, NAV).toBe('PROROGATION')

    // Réponse saisie par le formulaire complet (changement de statut) : la démarche est effacée.
    await page.goto(`/cautions/${idDemarche}/edit`, NAV)
    await page.getByRole('combobox', { name: /Statut/ }).click()
    await page.getByRole('option', { name: 'Expirée' }).click()
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect.poll(async () => (await ligne(idDemarche)).demarcheType, NAV).toBeNull()
    expect((await ligne(idDemarche)).statut).toBe('EXPIREE')
    const audit = await requeteLocale<{ d: string }>(
      `SELECT metadata->>'demarche' AS d FROM audit_logs WHERE "entityId" = $1 AND metadata ? 'demarche' ORDER BY "createdAt"`, [idDemarche])
    expect(audit.map((a) => a.d)).toEqual(['notée', 'effacée'])

    // Nouvelle échéance dans le passé : refusée, échéance inchangée.
    await page.goto(`/cautions?onglet=par-banque&banque=${BANQUE_ID}`, NAV)
    const avant = (await ligne(idEcheance)).dateEcheance.getTime()
    await page.getByRole('button', { name: `Corriger la caution ${P} C-01` }).click()
    await page.getByRole('menuitem', { name: 'Nouvelle échéance' }).click()
    const hier = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
    await page.getByRole('dialog').getByLabel("Nouvelle date d'échéance").fill(hier)
    await page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect((await ligne(idEcheance)).dateEcheance.getTime()).toBe(avant)
    await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click()

    // Caution soldée (appelée) : aucune correction proposée.
    await expect(page.getByRole('button', { name: `Corriger la caution ${P} C-03` })).toHaveCount(0)
  })

  test('EXPLOITATION : ni onglet, ni export', async ({ page }) => {
    await login(page, TEST_USERS.exploitation)
    await page.goto('/cautions?onglet=par-banque', NAV)
    await expect(page).not.toHaveURL(/onglet=par-banque/)
    const res = await page.request.get(`/api/exports-pdf/rapport-banque?banque=${BANQUE_ID}`)
    expect(res.status()).toBe(403)
  })

  test('VISITEUR : ni onglet, ni export', async ({ page }) => {
    await login(page, TEST_USERS.visiteur)
    await page.goto('/cautions?onglet=par-banque', NAV)
    await expect(page).not.toHaveURL(/onglet=par-banque/)
    await expect(page.getByRole('tab', { name: 'Par banque' })).toHaveCount(0)
    for (const url of [
      `/api/exports-pdf/rapport-banque?banque=${BANQUE_ID}`,
      `/api/exports/rapport-banque?banque=${BANQUE_ID}&variante=travail`,
    ]) {
      const res = await page.request.get(url)
      expect(res.status(), url).toBe(403)
    }
  })
})
