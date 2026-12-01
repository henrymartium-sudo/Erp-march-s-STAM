'use client'

import { usePathname, useRouter } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { OngletCautions } from '@/lib/cautions/onglets'

/** Onglets « Liste » / « Par banque » dans l'adresse ; seul le contenu de l'onglet actif est rendu par le serveur. */
export function OngletsCautions({ onglet, children }: { onglet: OngletCautions; children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <Tabs
      value={onglet}
      onValueChange={(v) => router.push(v === 'liste' ? pathname : `${pathname}?onglet=${v}`, { scroll: false })}
      className="space-y-4"
    >
      <TabsList className="h-auto flex-wrap justify-start">
        <TabsTrigger value="liste" className="min-h-11">Liste</TabsTrigger>
        <TabsTrigger value="par-banque" className="min-h-11">Par banque</TabsTrigger>
      </TabsList>
      <TabsContent value={onglet} className="space-y-6">{children}</TabsContent>
    </Tabs>
  )
}
