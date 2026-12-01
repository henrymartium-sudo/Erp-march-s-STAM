// Règles de la liste fermée des banques (ADR 0001, DOMAINE.md « Banque ») — fonctions pures, sans accès à la base.

/** Seul l'ADMIN gère la fiche des banques (création, modification, archivage, suppression). */
export const ROLES_GESTION_BANQUES = ['ADMIN'] as const

export function peutGererBanques(role?: string | null): boolean {
  return (ROLES_GESTION_BANQUES as readonly string[]).includes(role ?? '')
}

export type VerdictSuppressionBanque = { autorisee: true } | { autorisee: false; message: string }

/** Une banque qui a des cautions s'archive, elle ne se supprime pas. */
export function verdictSuppressionBanque(nombreCautions: number): VerdictSuppressionBanque {
  if (nombreCautions > 0) {
    return {
      autorisee: false,
      message: `Cette banque porte ${nombreCautions} caution(s) : archivez-la au lieu de la supprimer`,
    }
  }
  return { autorisee: true }
}

/** Banques proposées dans le formulaire de caution : actives seulement, triées par nom. */
export function banquesProposees<T extends { nom: string; actif: boolean }>(banques: T[]): T[] {
  return banques
    .filter((b) => b.actif)
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }))
}
