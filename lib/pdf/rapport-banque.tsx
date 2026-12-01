/**
 * Rapport gestionnaire d'une banque en PDF (@react-pdf/renderer), A4 paysage.
 * En-tête STAM, banque, gestionnaire, date ; cautions en cours ; appelées en section séparée ; pied = encours et demandes.
 * Contenu : `lib/cautions/rapport.ts` (aucune colonne interne).
 */

import React from 'react'
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer'
import { formatDateCourt, formatMontant } from '@/lib/utils/format'
import { COLONNES_GESTIONNAIRE, type LigneGestionnaire, type RapportGestionnaire } from '@/lib/cautions/rapport'
import type { EnteteRapport } from '@/lib/cautions/rapport-excel'

const VIOLET = '#6B46C1'
const GRIS = '#6B7280'
const BORD = '#E5E7EB'

/** Helvetica (WinAnsi) n'a pas l'espace fine insécable d'Intl fr-FR : on la remplace par l'espace insécable. */
const pourPdf = (t: string) => t.replace(/ /g, ' ')

const LARGEURS: Record<keyof LigneGestionnaire, string> = {
  reference: '11%', type: '13%', montant: '11%', dateEmission: '8%', dateEcheance: '8%', dossier: '20%', autorite: '13%', demande: '7%', pieceJointe: '9%',
}

const s = StyleSheet.create({
  page: { padding: 30, paddingBottom: 50, fontSize: 9, fontFamily: 'Helvetica', color: '#1F2937' },
  entete: { borderBottom: `2px solid ${VIOLET}`, paddingBottom: 8, marginBottom: 12 },
  titre: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: VIOLET, marginBottom: 4 },
  meta: { fontSize: 10, marginBottom: 2 },
  section: { fontSize: 11, fontFamily: 'Helvetica-Bold', marginTop: 10, marginBottom: 4 },
  rangeeTete: { flexDirection: 'row', backgroundColor: VIOLET, paddingVertical: 5 },
  celluleTete: { color: '#FFFFFF', fontFamily: 'Helvetica-Bold', paddingHorizontal: 3 },
  rangee: { flexDirection: 'row', borderBottom: `1px solid ${BORD}`, paddingVertical: 5 },
  cellule: { paddingHorizontal: 3 },
  droite: { textAlign: 'right' },
  vide: { color: GRIS, marginVertical: 4 },
  pied: { marginTop: 14, padding: 10, borderLeft: `4px solid ${VIOLET}`, backgroundColor: '#F9FAFB' },
  piedLigne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  gras: { fontFamily: 'Helvetica-Bold' },
  basDePage: { position: 'absolute', bottom: 20, left: 30, right: 30, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8, color: GRIS },
})

function valeur(l: LigneGestionnaire, cle: keyof LigneGestionnaire): string {
  const v = l[cle]
  if (v instanceof Date) return formatDateCourt(v)
  if (typeof v === 'number') return pourPdf(formatMontant(v))
  return v
}

function Tableau({ lignes, colonnes }: { lignes: LigneGestionnaire[]; colonnes: typeof COLONNES_GESTIONNAIRE }) {
  return (
    <View>
      <View style={s.rangeeTete} fixed>
        {colonnes.map((c) => (
          <View key={c.key} style={{ width: LARGEURS[c.key] }}>
            <Text style={[s.celluleTete, c.key === 'montant' ? s.droite : {}]}>{c.header}</Text>
          </View>
        ))}
      </View>
      {lignes.map((l) => (
        <View key={l.reference} style={s.rangee} wrap={false}>
          {colonnes.map((c) => (
            <View key={c.key} style={{ width: LARGEURS[c.key] }}>
              <Text style={[s.cellule, c.key === 'montant' ? s.droite : {}]}>{valeur(l, c.key)}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}

function Ligne({ libelle, valeur: v, gras }: { libelle: string; valeur: string; gras?: boolean }) {
  return (
    <View style={s.piedLigne}>
      <Text style={gras ? s.gras : {}}>{libelle}</Text>
      <Text style={gras ? s.gras : {}}>{pourPdf(v)}</Text>
    </View>
  )
}

function RapportPDF({ e, r }: { e: EnteteRapport; r: RapportGestionnaire }) {
  const colonnesAppelees = COLONNES_GESTIONNAIRE.filter((c) => c.key !== 'demande' && c.key !== 'pieceJointe')
  return (
    <Document title={`Rapport des cautions — ${e.banque}`} author="STAM">
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.entete}>
          <Text style={s.titre}>STAM — Rapport des cautions</Text>
          <Text style={s.meta}>Banque : {e.banque}</Text>
          <Text style={s.meta}>Gestionnaire de compte : {e.gestionnaire ?? '—'}</Text>
          <Text style={s.meta}>Date : {formatDateCourt(e.date)}</Text>
        </View>

        <Text style={s.section}>Cautions en cours</Text>
        {r.lignes.length === 0
          ? <Text style={s.vide}>Aucune caution en cours chez cette banque.</Text>
          : <Tableau lignes={r.lignes} colonnes={COLONNES_GESTIONNAIRE} />}

        {r.appelees.length > 0 && (
          <View wrap={false}>
            <Text style={s.section}>Cautions appelées</Text>
            <Tableau lignes={r.appelees} colonnes={colonnesAppelees} />
          </View>
        )}

        <View style={s.pied} wrap={false}>
          <Ligne libelle="Encours total" valeur={formatMontant(r.pied.encours)} gras />
          <Ligne libelle="Nombre de cautions en cours" valeur={String(r.pied.nombre)} />
          <Ligne libelle="Mainlevées demandées" valeur={String(r.pied.mainlevees)} />
          <Ligne libelle="Prorogations demandées" valeur={String(r.pied.prorogations)} />
          {r.appelees.length > 0 && <Ligne libelle="Cautions appelées (hors encours)" valeur={formatMontant(r.pied.appelees)} />}
        </View>

        <View style={s.basDePage} fixed>
          <Text>STAM — {e.banque}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}

export async function pdfRapportGestionnaire(e: EnteteRapport, r: RapportGestionnaire): Promise<Buffer> {
  const blob = await pdf(<RapportPDF e={e} r={r} />).toBlob()
  return Buffer.from(await blob.arrayBuffer())
}
