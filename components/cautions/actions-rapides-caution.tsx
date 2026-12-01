'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import type { TypeDemarche } from '@prisma/client'
import { toast } from '@/lib/utils/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { marquerCautionLiberee, noterDemarcheCaution, saisirNouvelleEcheance } from '@/lib/actions/cautions'

type Mode = 'demarche' | 'echeance' | 'liberer'

const TITRES: Record<Mode, string> = {
  demarche: 'Démarche lancée auprès de la banque',
  echeance: 'Nouvelle échéance',
  liberer: 'Marquer la caution libérée',
}

const aujourdhuiSaisie = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Boutons rapides d'une ligne du rapport par banque : noter la démarche, ou saisir la réponse de la banque. */
export function ActionsRapidesCaution({ id, reference, demarcheSuggeree }: {
  id: string
  reference: string
  demarcheSuggeree: TypeDemarche
}) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode | null>(null)
  const [enCours, demarrer] = useTransition()
  const [typeDemarche, setTypeDemarche] = useState<TypeDemarche>(demarcheSuggeree)
  const [date, setDate] = useState('')

  const ouvrir = (m: Mode) => {
    setTypeDemarche(demarcheSuggeree)
    setDate(m === 'demarche' ? aujourdhuiSaisie() : '')
    setMode(m)
  }

  const valider = (e: React.FormEvent) => {
    e.preventDefault()
    if (!mode) return
    demarrer(async () => {
      const r = mode === 'demarche'
        ? await noterDemarcheCaution({ id, type: typeDemarche, date })
        : mode === 'echeance'
          ? await saisirNouvelleEcheance({ id, dateEcheance: date })
          : await marquerCautionLiberee(id)
      if (!r.success) { toast.error(r.error); return }
      toast.success(mode === 'demarche' ? 'Démarche notée' : mode === 'echeance' ? 'Échéance enregistrée' : 'Caution libérée')
      setMode(null)
      router.refresh()
    })
  }

  const champDate = `${id}-date`

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="min-h-11" aria-label={`Corriger la caution ${reference}`}>
            Corriger
            <ChevronDown className="ml-1 h-4 w-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => ouvrir('demarche')}>Démarche lancée le…</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => ouvrir('echeance')}>Nouvelle échéance</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => ouvrir('liberer')}>Marquer libérée</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={mode !== null} onOpenChange={(o) => { if (!o) setMode(null) }}>
        <DialogContent>
          <form onSubmit={valider} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{mode ? TITRES[mode] : ''}</DialogTitle>
              <DialogDescription>
                Caution {reference}.{' '}
                {mode === 'demarche' && 'L\'action sort de « À traiter » jusqu\'à 7 jours de l\'échéance, ou jusqu\'à la réponse de la banque.'}
                {mode === 'echeance' && 'Réponse de la banque : la démarche en attente est effacée.'}
                {mode === 'liberer' && 'La banque a donné mainlevée : la caution sort de l\'encours.'}
              </DialogDescription>
            </DialogHeader>

            {mode === 'demarche' && (
              <div className="space-y-2">
                <Label htmlFor={`${id}-type`}>Démarche</Label>
                <Select value={typeDemarche} onValueChange={(v) => setTypeDemarche(v as TypeDemarche)}>
                  <SelectTrigger id={`${id}-type`} className="min-h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PROROGATION">Prorogation</SelectItem>
                    <SelectItem value="MAINLEVEE">Mainlevée</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {mode !== 'liberer' && (
              <div className="space-y-2">
                <Label htmlFor={champDate}>{mode === 'demarche' ? 'Date de la démarche' : 'Nouvelle date d\'échéance'}</Label>
                <Input id={champDate} type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" className="min-h-11" onClick={() => setMode(null)}>Annuler</Button>
              <Button type="submit" className="min-h-11" disabled={enCours}>
                {mode === 'liberer' ? 'Marquer libérée' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
