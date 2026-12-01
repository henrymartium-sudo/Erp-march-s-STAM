'use client'

import { useState } from 'react'
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { toast } from '@/lib/utils/toast'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'

type Export = 'gestionnaire-pdf' | 'gestionnaire-xlsx' | 'travail-xlsx'

const URLS: Record<Export, (id: string) => string> = {
  'gestionnaire-pdf': (id) => `/api/exports-pdf/rapport-banque?banque=${encodeURIComponent(id)}`,
  'gestionnaire-xlsx': (id) => `/api/exports/rapport-banque?banque=${encodeURIComponent(id)}&variante=gestionnaire`,
  'travail-xlsx': (id) => `/api/exports/rapport-banque?banque=${encodeURIComponent(id)}&variante=travail`,
}

/** Exports d'une banque : rapport gestionnaire (PDF, Excel) à remettre, tableau de travail interne (Excel). */
export function ExportsBanque({ banqueId }: { banqueId: string }) {
  const [enCours, setEnCours] = useState<Export | null>(null)

  async function telecharger(e: Export) {
    setEnCours(e)
    try {
      const res = await fetch(URLS[e](banqueId))
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Erreur lors de l'export")
      const nom = res.headers.get('Content-Disposition')?.match(/filename="(.+)"/)?.[1] ?? 'rapport'
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = nom
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('Export réussi', { description: `Le fichier ${nom} a été téléchargé` })
    } catch (err) {
      toast.error("Erreur lors de l'export", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setEnCours(null)
    }
  }

  const item = (e: Export, icone: React.ReactNode, titre: string, aide: string) => (
    <DropdownMenuItem onSelect={() => telecharger(e)} disabled={enCours !== null} className="cursor-pointer">
      {icone}
      <div className="flex flex-col">
        <span className="font-medium">{titre}</span>
        <span className="text-xs text-muted-foreground">{aide}</span>
      </div>
    </DropdownMenuItem>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={enCours !== null} className="min-h-11">
          {enCours ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Download className="mr-2 h-4 w-4" aria-hidden />}
          {enCours ? 'Export en cours…' : 'Exporter'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Rapport gestionnaire (à remettre)</DropdownMenuLabel>
        {item('gestionnaire-pdf', <FileText className="mr-2 h-4 w-4 text-red-600" aria-hidden />, 'Rapport gestionnaire (PDF)', 'Sans information interne')}
        {item('gestionnaire-xlsx', <FileSpreadsheet className="mr-2 h-4 w-4 text-green-600" aria-hidden />, 'Rapport gestionnaire (Excel)', 'Sans information interne')}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Usage interne</DropdownMenuLabel>
        {item('travail-xlsx', <FileSpreadsheet className="mr-2 h-4 w-4 text-green-600" aria-hidden />, 'Tableau de travail (Excel)', 'Toutes les colonnes, pièces manquantes comprises')}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
