'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Plus } from 'lucide-react'
import { toast } from '@/lib/utils/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { archiverBanque, createBanque, updateBanque } from '@/lib/actions/banques'

export interface FicheBanque {
  id: string
  nom: string
  gestionnaireNom: string | null
  gestionnaireTelephone: string | null
  gestionnaireEmail: string | null
  actif: boolean
}

/** Fiche banque (ADMIN) : création sans `banque`, modification et archivage avec. */
export function FicheBanqueDialog({ banque }: { banque?: FicheBanque }) {
  const router = useRouter()
  const [ouvert, setOuvert] = useState(false)
  const [enCours, demarrer] = useTransition()
  const [champs, setChamps] = useState({
    nom: banque?.nom ?? '',
    gestionnaireNom: banque?.gestionnaireNom ?? '',
    gestionnaireTelephone: banque?.gestionnaireTelephone ?? '',
    gestionnaireEmail: banque?.gestionnaireEmail ?? '',
  })
  const maj = (cle: keyof typeof champs) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setChamps((c) => ({ ...c, [cle]: e.target.value }))

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault()
    demarrer(async () => {
      const r = banque ? await updateBanque({ id: banque.id, ...champs }) : await createBanque(champs)
      if (!r.success) { toast.error(r.error); return }
      toast.success(banque ? 'Fiche banque enregistrée' : 'Banque créée')
      setOuvert(false)
      router.refresh()
    })
  }

  const basculerArchive = () => {
    if (!banque) return
    demarrer(async () => {
      const r = await archiverBanque(banque.id, banque.actif)
      if (!r.success) { toast.error(r.error); return }
      toast.success(banque.actif ? 'Banque archivée' : 'Banque réactivée')
      setOuvert(false)
      router.refresh()
    })
  }

  const idBase = banque ? `banque-${banque.id}` : 'banque-nouvelle'

  return (
    <Dialog open={ouvert} onOpenChange={setOuvert}>
      <DialogTrigger asChild>
        {banque ? (
          <Button variant="ghost" size="sm" className="min-h-11" aria-label={`Modifier la fiche de ${banque.nom}`}>
            <Pencil className="h-4 w-4" />
            <span className="ml-2">Fiche</span>
          </Button>
        ) : (
          <Button variant="outline" className="min-h-11">
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle banque
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={enregistrer} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{banque ? `Fiche de ${banque.nom}` : 'Nouvelle banque'}</DialogTitle>
            <DialogDescription>
              Le gestionnaire de compte reçoit le rapport de sa banque.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`${idBase}-nom`}>Nom de la banque</Label>
            <Input id={`${idBase}-nom`} value={champs.nom} onChange={maj('nom')} required maxLength={200} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${idBase}-gestionnaire`}>Gestionnaire de compte</Label>
            <Input id={`${idBase}-gestionnaire`} value={champs.gestionnaireNom} onChange={maj('gestionnaireNom')} maxLength={200} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`${idBase}-tel`}>Téléphone</Label>
              <Input id={`${idBase}-tel`} type="tel" value={champs.gestionnaireTelephone} onChange={maj('gestionnaireTelephone')} maxLength={50} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${idBase}-email`}>E-mail</Label>
              <Input id={`${idBase}-email`} type="email" value={champs.gestionnaireEmail} onChange={maj('gestionnaireEmail')} maxLength={200} />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            {banque ? (
              <Button type="button" variant="outline" onClick={basculerArchive} disabled={enCours}>
                {banque.actif ? 'Archiver' : 'Réactiver'}
              </Button>
            ) : <span />}
            <Button type="submit" disabled={enCours}>{enCours ? 'Enregistrement…' : 'Enregistrer'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
