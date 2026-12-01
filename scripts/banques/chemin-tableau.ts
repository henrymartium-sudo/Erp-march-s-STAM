// Garde du tableau de regroupement (vrais noms) : jamais dans le dépôt public (ADR 0003).
import { realpathSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

/**
 * Vrai si le fichier visé est dans le dépôt, liens et jonctions résolus — ou si on ne peut pas prouver le contraire
 * (dossier parent introuvable).
 */
export function estDansLeDepot(chemin: string, racineDepot: string): boolean {
  let dossier: string
  let depot: string
  try {
    dossier = realpathSync.native(dirname(resolve(chemin)))
    depot = realpathSync.native(resolve(racineDepot))
  } catch {
    return true
  }
  const cible = join(dossier, basename(chemin))
  const casse = (p: string) => (process.platform === 'win32' ? p.toLowerCase() : p)
  const rel = relative(casse(depot), casse(cible))
  return rel === '' || !(rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel))
}
