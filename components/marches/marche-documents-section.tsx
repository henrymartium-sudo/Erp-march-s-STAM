'use client'

import { DocumentsRattachesSection } from '@/components/documents/documents-rattaches-section'

/** Section d'affichage des documents associés à un marché */
export function MarcheDocumentsSection({ marcheId }: { marcheId: string }) {
  return <DocumentsRattachesSection rattachement={{ marcheId }} />
}
