import { test, expect } from '@playwright/test'
import { syntheseBanque } from '../../lib/cautions/banque'
import ExcelJS from 'exceljs'
import { excelRapportGestionnaire, excelTableauDeTravail } from '../../lib/cautions/rapport-excel'
import { rapportGestionnaire, tableauDeTravail, COLONNES_GESTIONNAIRE, type CautionExport } from '../../lib/cautions/rapport'

const AUJ = new Date('2026-12-01T10:00:00Z')
const J = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 9))

const MARCHE = { id: 'm1', numero: 'M-001', objet: 'Fourniture de véhicules', autoriteContractanteNom: 'Ministère X', statut: 'EN_EXECUTION' as const, garantiesLiberees: null, documents: [] }
const MARCHE_CLOS = { ...MARCHE, id: 'm2', numero: 'M-002', statut: 'CLOTURE' as const, garantiesLiberees: true, documents: [{ id: 'd1', type: 'PV_RECEPTION_DEFINITIVE' as const, deleted: false }] }
const OPP_PERDUE = { id: 'o1', reference: 'AO-9', objet: 'Pick-up', autoriteContractante: 'Mairie Y', statut: 'PERDUE' as const, documents: [] }

let n = 0
function caution(p: Partial<CautionExport>): CautionExport {
  n += 1
  return {
    id: `c${n}`, reference: `C-${n}`, type: 'BONNE_EXECUTION', statut: 'ACTIVE', montant: 100,
    dateEmission: J(-200), dateEcheance: J(60), banqueId: 'b1', opportunite: null, marche: MARCHE,
    demarcheType: null, demarcheDate: null, ...p,
  }
}

const cs: CautionExport[] = [
  caution({ montant: 1000, dateEcheance: J(10) }), // prorogation
  caution({ montant: 500, marche: MARCHE_CLOS, dateEcheance: J(-5) }), // mainlevée, statut à corriger, pièce présente
  caution({ montant: 300, statut: 'EXPIREE', marche: null, opportunite: OPP_PERDUE, type: 'SOUMISSION', dateEcheance: J(-40) }), // expirée, plus nécessaire : mainlevée
  caution({ montant: 200, marche: null }), // à rattacher
  caution({ montant: 50, demarcheType: 'MAINLEVEE', demarcheDate: J(-2), marche: MARCHE_CLOS }), // en attente (mainlevée)
  caution({ montant: 700, statut: 'APPELEE' }),
  caution({ montant: 9999, statut: 'LIBEREE' }),
]

test.describe('rapport gestionnaire', () => {
  const r = rapportGestionnaire(cs, AUJ)

  test('encours carte = total rapport', () => {
    expect(r.pied.encours).toBe(syntheseBanque(cs, AUJ).encours.montant)
    expect(r.lignes.reduce((s, l) => s + l.montant, 0)).toBe(r.pied.encours)
  })

  test('cautions non soldées dans les lignes, appelées dans une section séparée, libérées absentes', () => {
    expect(r.lignes).toHaveLength(5)
    expect(r.appelees.map((l) => l.montant)).toEqual([700])
    expect(r.pied.appelees).toBe(700)
    expect([...r.lignes, ...r.appelees].some((l) => l.montant === 9999)).toBe(false)
  })

  test('aucune colonne interne', () => {
    const cles = Object.keys(r.lignes[0]!).sort()
    expect(cles).toEqual(COLONNES_GESTIONNAIRE.map((c) => c.key).sort())
    for (const interdit of ['statut', 'piece', 'action', 'demarche', 'note', 'aTraiter']) {
      expect(cles.some((k) => k.toLowerCase() === interdit.toLowerCase())).toBe(false)
    }
    const texte = JSON.stringify(r)
    expect(texte).not.toMatch(/manquante|à corriger|À rattacher|urgente|Active|Expirée/i)
  })

  test('demande et pièce annoncée ; pied = mainlevées et prorogations demandées', () => {
    const parRef = Object.fromEntries(r.lignes.map((l) => [l.reference, l]))
    expect(parRef['C-1']!.demande).toBe('Prorogation')
    expect(parRef['C-2']!.demande).toBe('Mainlevée')
    expect(parRef['C-2']!.pieceJointe).toBe('PV de réception définitive')
    expect(parRef['C-3']!.demande).toBe('Mainlevée')
    expect(parRef['C-4']!.demande).toBe('')
    expect(parRef['C-5']!.demande).toBe('Mainlevée')
    expect(r.pied).toMatchObject({ mainlevees: 3, prorogations: 1, nombre: 5 })
  })

  test('lignes triées par échéance, rattachement lisible', () => {
    const echeances = r.lignes.map((l) => l.dateEcheance.getTime())
    expect(echeances).toEqual([...echeances].sort((a, b) => a - b))
    expect(r.lignes.find((l) => l.reference === 'C-1')!.dossier).toBe('Marché M-001 — Fourniture de véhicules')
    expect(r.lignes.find((l) => l.reference === 'C-3')!.autorite).toBe('Mairie Y')
  })
})

test.describe('tableau de travail interne', () => {
  const t = tableauDeTravail(cs, AUJ)

  test('toutes les cautions non libérées, avec les colonnes internes', () => {
    expect(t).toHaveLength(6)
    const c2 = t.find((l) => l.reference === 'C-2')!
    expect(c2.action).toBe('Mainlevée — statut à corriger')
    expect(c2.piece).toBe('Pièce présente')
    expect(t.find((l) => l.reference === 'C-1')!.piece).toBe('Pièce manquante')
    expect(t.find((l) => l.reference === 'C-5')!.demarche).toBe('Mainlevée')
    expect(t.find((l) => l.reference === 'C-6')!.statut).toBe('Appelée')
  })
})

test.describe('fichiers produits', () => {
  const entete = { banque: 'Banque [E2E]', gestionnaire: 'Gestionnaire Test', date: AUJ }

  test('Excel du rapport gestionnaire : en-tête, pied = encours, aucune colonne interne', async () => {
    const r = rapportGestionnaire(cs, AUJ)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await excelRapportGestionnaire(entete, r) as unknown as ArrayBuffer)
    const valeurs: unknown[][] = []
    wb.worksheets[0]!.eachRow((row) => valeurs.push((row.values as unknown[]).slice(1)))
    const texte = valeurs.map((v) => v.join('|')).join('\n')
    expect(texte).toContain('STAM')
    expect(texte).toContain('Banque : Banque [E2E]')
    expect(texte).toContain('Gestionnaire de compte : Gestionnaire Test')
    expect(texte).toContain('Cautions appelées')
    expect(texte).not.toMatch(/manquante|Statut|Action proposée|Démarche|à corriger/i)
    const encours = valeurs.find((v) => v[0] === 'Encours total (FCFA)')
    expect(encours?.[1]).toBe(syntheseBanque(cs, AUJ).encours.montant)
  })

  // PDF : vérifié par le parcours tests/cautions/rapport-bancaire.spec.ts (le moteur de @react-pdf ne se monte pas dans ce lanceur).

  test('Excel du tableau de travail : colonnes internes présentes', async () => {
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await excelTableauDeTravail(entete, tableauDeTravail(cs, AUJ)) as unknown as ArrayBuffer)
    const texte: string[] = []
    wb.worksheets[0]!.eachRow((row) => texte.push((row.values as unknown[]).join('|')))
    expect(texte.join('\n')).toMatch(/Pièce manquante/)
    expect(texte.join('\n')).toMatch(/Action proposée/)
  })
})
