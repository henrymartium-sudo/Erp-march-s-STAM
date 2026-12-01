/**
 * Exports Excel d'une banque (ExcelJS) : rapport gestionnaire et tableau de travail interne.
 * Le contenu vient de `lib/cautions/rapport.ts` ; ce fichier ne fait que la mise en page.
 */

import ExcelJS from 'exceljs'
import { formatDateCourt } from '@/lib/utils/format'
import { COLONNES_GESTIONNAIRE, COLONNES_TRAVAIL, type LigneGestionnaire, type LigneTravail, type RapportGestionnaire } from './rapport'

export interface EnteteRapport { banque: string; gestionnaire: string | null; date: Date }

const VIOLET = 'FF6B46C1'
const LARGEURS_GESTIONNAIRE: Record<keyof LigneGestionnaire, number> = {
  reference: 18, type: 28, montant: 16, dateEmission: 12, dateEcheance: 12, dossier: 42, autorite: 28, demande: 14, pieceJointe: 24,
}

function enteteFeuille(ws: ExcelJS.Worksheet, titre: string, e: EnteteRapport, nbColonnes: number) {
  const lignes = [
    titre,
    `Banque : ${e.banque}`,
    `Gestionnaire de compte : ${e.gestionnaire ?? '—'}`,
    `Date : ${formatDateCourt(e.date)}`,
  ]
  lignes.forEach((texte, i) => {
    const row = ws.addRow([texte])
    ws.mergeCells(row.number, 1, row.number, nbColonnes)
    row.font = i === 0 ? { bold: true, size: 14, color: { argb: VIOLET } } : { size: 11 }
  })
  ws.addRow([])
}

function tableau<T>(ws: ExcelJS.Worksheet, colonnes: { key: keyof T; header: string }[], lignes: T[]) {
  const tete = ws.addRow(colonnes.map((c) => c.header))
  tete.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } }
    cell.alignment = { vertical: 'middle', wrapText: true }
  })
  for (const l of lignes) {
    const row = ws.addRow(colonnes.map((c) => (l[c.key] ?? '') as ExcelJS.CellValue))
    colonnes.forEach((c, i) => {
      const cell = row.getCell(i + 1)
      if (cell.value instanceof Date) cell.numFmt = 'dd/mm/yyyy'
      else if (typeof cell.value === 'number') cell.numFmt = '#,##0'
      cell.alignment = { vertical: 'top', wrapText: true }
    })
  }
}

function libelleLigne(ws: ExcelJS.Worksheet, texte: string, valeur?: number | string, gras = false) {
  const row = ws.addRow(valeur === undefined ? [texte] : [texte, valeur])
  row.font = { bold: gras }
  if (typeof valeur === 'number') row.getCell(2).numFmt = '#,##0'
}

export async function excelRapportGestionnaire(e: EnteteRapport, r: RapportGestionnaire): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'STAM'
  const ws = wb.addWorksheet('Rapport')
  ws.columns = COLONNES_GESTIONNAIRE.map((c) => ({ width: LARGEURS_GESTIONNAIRE[c.key] }))
  enteteFeuille(ws, 'STAM — Rapport des cautions', e, COLONNES_GESTIONNAIRE.length)

  libelleLigne(ws, 'Cautions en cours', undefined, true)
  if (r.lignes.length === 0) libelleLigne(ws, 'Aucune caution en cours chez cette banque.')
  else tableau(ws, COLONNES_GESTIONNAIRE, r.lignes)

  if (r.appelees.length > 0) {
    ws.addRow([])
    libelleLigne(ws, 'Cautions appelées', undefined, true)
    tableau(ws, COLONNES_GESTIONNAIRE.filter((c) => c.key !== 'demande' && c.key !== 'pieceJointe'), r.appelees)
  }

  ws.addRow([])
  libelleLigne(ws, 'Encours total (FCFA)', r.pied.encours, true)
  libelleLigne(ws, 'Nombre de cautions en cours', r.pied.nombre)
  libelleLigne(ws, 'Mainlevées demandées', r.pied.mainlevees)
  libelleLigne(ws, 'Prorogations demandées', r.pied.prorogations)
  if (r.appelees.length > 0) libelleLigne(ws, 'Cautions appelées (FCFA, hors encours)', r.pied.appelees)

  return Buffer.from(await wb.xlsx.writeBuffer())
}

export async function excelTableauDeTravail(e: EnteteRapport, lignes: LigneTravail[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'STAM'
  const ws = wb.addWorksheet('Tableau de travail')
  ws.columns = COLONNES_TRAVAIL.map((c) => ({ width: c.width }))
  enteteFeuille(ws, 'Tableau de travail interne — ne pas remettre à la banque', e, COLONNES_TRAVAIL.length)
  if (lignes.length === 0) libelleLigne(ws, 'Aucune caution active chez cette banque.')
  else tableau(ws, COLONNES_TRAVAIL, lignes)
  return Buffer.from(await wb.xlsx.writeBuffer())
}
