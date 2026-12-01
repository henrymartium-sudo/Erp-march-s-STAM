import Link from 'next/link'
import { rattachementDocument, type DocumentAvecMarche } from '@/lib/utils/document'

/** Lien vers le marché ou l'opportunité d'un document ; `vide` si aucun rattachement. */
export function LienRattachement({ document, vide = null }: {
  document: Partial<Pick<DocumentAvecMarche, 'marche' | 'opportunite'>>
  vide?: React.ReactNode
}) {
  const r = rattachementDocument(document)
  if (!r) return <>{vide}</>
  return <Link href={r.href} title={r.titre} className="text-stam-accent hover:underline">{r.libelle}</Link>
}
