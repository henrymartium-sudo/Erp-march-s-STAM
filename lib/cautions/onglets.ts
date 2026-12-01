// Onglets de /cautions, lus dans l'adresse (?onglet=liste|par-banque&banque=<id>).

export const ONGLETS_CAUTIONS = ['liste', 'par-banque'] as const
export type OngletCautions = (typeof ONGLETS_CAUTIONS)[number]

/** Valeur absente ou inconnue : Liste. */
export function lireOngletCautions(valeur: string | null | undefined): OngletCautions {
  return (ONGLETS_CAUTIONS as readonly string[]).includes(valeur ?? '') ? (valeur as OngletCautions) : 'liste'
}

/** « Par banque » : ADMIN et AVANCE (spec du rapport bancaire). */
export const ROLES_PAR_BANQUE = ['ADMIN', 'AVANCE'] as const

export function peutVoirParBanque(role?: string | null): boolean {
  return (ROLES_PAR_BANQUE as readonly string[]).includes(role ?? '')
}
