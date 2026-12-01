// Regroupement des noms de banque saisis librement (ADR 0001 et 0003) — fonctions pures, sans accès à la base.
// Le tableau proposé contient de vrais noms : il est écrit hors dépôt par scripts/banques/regrouper.ts.

import { z } from 'zod'
import { banqueSchema } from '../validations/banque'

export type CautionANommer = { id: string; banqueNom: string; banqueContact: string | null }

export type GroupeBanque = {
  /** Graphie retenue pour la fiche : la plus fréquente, espaces nettoyés. */
  nom: string
  /** Graphies distinctes rencontrées (espaces nettoyés). */
  variantes: string[]
  cautionIds: string[]
  /** Premier contact non vide, dans l'ordre reçu. */
  contact: string | null
}

const nettoyer = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Clé insensible à la casse, aux accents, aux espaces et à la ponctuation (un sigle pointé vaut le sigle collé). */
export function cleNomBanque(nom: string): string {
  return nom
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export function proposerRegroupement(cautions: CautionANommer[]): GroupeBanque[] {
  type Accumulateur = { graphies: Map<string, number>; cautionIds: string[]; contact: string | null }
  const parCle = new Map<string, Accumulateur>()
  for (const c of cautions) {
    const cle = cleNomBanque(c.banqueNom)
    const g: Accumulateur = parCle.get(cle) ?? { graphies: new Map(), cautionIds: [], contact: null }
    const graphie = nettoyer(c.banqueNom)
    g.graphies.set(graphie, (g.graphies.get(graphie) ?? 0) + 1)
    g.cautionIds.push(c.id)
    if (g.contact === null && c.banqueContact && c.banqueContact.trim() !== '') g.contact = c.banqueContact.trim()
    parCle.set(cle, g)
  }
  return [...parCle.values()]
    .map((g) => {
      // Plus fréquente d'abord ; à égalité, ordre alphabétique (stable d'une simulation à l'autre).
      const variantes = [...g.graphies.keys()]
      const nom = [...variantes].sort((a, b) => g.graphies.get(b)! - g.graphies.get(a)! || a.localeCompare(b, 'fr'))[0]!
      return { nom, variantes, cautionIds: g.cautionIds, contact: g.contact }
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }))
}

/** Place le contact repris dans le champ de la fiche qui lui correspond ; Abel corrige le tableau avant l'écriture. */
export function repartirContact(contact: string | null): {
  gestionnaireNom: string | null
  gestionnaireTelephone: string | null
  gestionnaireEmail: string | null
} {
  const vide = { gestionnaireNom: null, gestionnaireTelephone: null, gestionnaireEmail: null }
  if (!contact || contact.trim() === '') return vide
  const v = contact.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { ...vide, gestionnaireEmail: v }
  if (/^[+\d][\d\s.\-()]{5,}$/.test(v)) return { ...vide, gestionnaireTelephone: v }
  return { ...vide, gestionnaireNom: v }
}

// ── Tableau validé par Abel (fichier JSON hors dépôt) ────────────────────────

// Mêmes contrôles que le formulaire de la fiche (sinon la fiche ne s'enregistrerait plus depuis l'interface).
const ligneTableauSchema = banqueSchema.extend({
  variantes: z.array(z.string()).optional(),
  cautionIds: z.array(z.string().min(1)).min(1),
  banqueExistanteId: z.string().min(1).nullable().optional(),
})

const tableauSchema = z.object({
  valide: z.boolean(),
  groupes: z.array(ligneTableauSchema).min(1),
})

export type LigneTableau = z.infer<typeof ligneTableauSchema>

export type VerdictTableau = { ok: true; groupes: LigneTableau[] } | { ok: false; erreurs: string[] }

/**
 * Garde avant toute écriture : le tableau doit être validé (`"valide": true`, posé par Abel après relecture)
 * et rattacher chaque caution encore sans banque une fois et une seule, sans caution étrangère.
 */
export function verifierTableau(tableau: unknown, cautionsSansBanque: string[]): VerdictTableau {
  const lu = tableauSchema.safeParse(tableau)
  if (!lu.success) return { ok: false, erreurs: ['Tableau illisible : ' + lu.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join(' ; ')] }
  if (lu.data.valide !== true) return { ok: false, erreurs: ['Tableau non validé : passer "valide" à true après relecture'] }

  const erreurs: string[] = []
  const attendues = new Set(cautionsSansBanque)
  const vues = new Set<string>()
  const cles = new Map<string, string>()
  for (const g of lu.data.groupes) {
    const cle = cleNomBanque(g.nom)
    if (cles.has(cle)) erreurs.push(`Deux groupes pour la même banque : « ${cles.get(cle)} » et « ${g.nom} »`)
    cles.set(cle, g.nom)
    for (const id of g.cautionIds) {
      if (vues.has(id)) erreurs.push(`Caution ${id} placée dans deux groupes`)
      else if (!attendues.has(id)) erreurs.push(`Caution ${id} inconnue ou déjà rattachée à une banque`)
      vues.add(id)
    }
  }
  const oubliees = cautionsSansBanque.filter((id) => !vues.has(id))
  if (oubliees.length > 0) erreurs.push(`Cautions sans banque absentes du tableau : ${oubliees.join(', ')}`)
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, groupes: lu.data.groupes }
}
