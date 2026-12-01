import Link from 'next/link'
import { AlertTriangle, ArrowLeft, Check, Phone, Mail, User } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CautionBadge } from './caution-badge'
import { ActionsRapidesCaution } from './actions-rapides-caution'
import { ExportsBanque } from './exports-banque'
import { FicheBanqueDialog } from '@/components/banques/fiche-banque-dialog'
import { formatDateCourt, formatMontant } from '@/lib/utils/format'
import { libelleAction, ordonnerCautions, syntheseBanque, type LigneBanque } from '@/lib/cautions/banque'
import { estNonSoldee, type ActionCaution } from '@/lib/cautions/regles'
import { libellePiece, pieceDeMainlevee } from '@/lib/cautions/piece'
import type { BanqueRapport, CautionRapport } from '@/lib/actions/banques'
import { cn } from '@/lib/utils'

interface ParBanqueProps {
  banques: BanqueRapport[]
  sansBanque: number
  banqueId?: string
  aujourdHui: Date
  peutGerer: boolean
}

const lienBanque = (id?: string) => (id ? `/cautions?onglet=par-banque&banque=${id}` : '/cautions?onglet=par-banque')

export function ParBanque({ banques, sansBanque, banqueId, aujourdHui, peutGerer }: ParBanqueProps) {
  const ouverte = banqueId ? banques.find((b) => b.id === banqueId) : undefined

  if (banqueId && !ouverte) {
    return (
      <div className="space-y-4">
        <RetourBanques />
        <p className="text-muted-foreground">Cette banque n&apos;existe pas ou n&apos;a plus de caution à suivre.</p>
      </div>
    )
  }
  if (ouverte) return <DetailBanque banque={ouverte} aujourdHui={aujourdHui} peutGerer={peutGerer} />

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Encours = cautions actives et expirées non libérées. « À mener » = cautions présentes dans « À traiter » du tableau de bord ;
          une démarche notée les met « en attente de la banque » jusqu&apos;à 7 jours de l&apos;échéance.
        </p>
        {peutGerer && <FicheBanqueDialog />}
      </div>
      {sansBanque > 0 && (
        <p className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {sansBanque} caution{sansBanque > 1 ? 's' : ''} non libérée{sansBanque > 1 ? 's' : ''} sans banque de la liste : elle{sansBanque > 1 ? 's' : ''} n&apos;apparai{sansBanque > 1 ? 'ssent' : 't'} sur aucune carte.
        </p>
      )}
      {banques.length === 0 ? (
        <p className="text-muted-foreground">Aucune banque enregistrée.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {banques.map((b) => <li key={b.id}><CarteBanque banque={b} aujourdHui={aujourdHui} peutGerer={peutGerer} /></li>)}
        </ul>
      )}
    </div>
  )
}

function CarteBanque({ banque, aujourdHui, peutGerer }: { banque: BanqueRapport; aujourdHui: Date; peutGerer: boolean }) {
  const s = syntheseBanque(banque.cautions, aujourdHui)
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-lg">
          <Link href={lienBanque(banque.id)} className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {banque.nom}
          </Link>
          {!banque.actif && <Badge variant="secondary" className="ml-2 align-middle">Archivée</Badge>}
        </CardTitle>
        {peutGerer && <FicheBanqueDialog banque={banque} />}
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <p className="text-sm text-muted-foreground">Encours</p>
          <p className="text-2xl font-semibold tabular-nums">{formatMontant(s.encours.montant)}</p>
          {s.encours.montantEchu > 0 && (
            <p className="text-sm text-amber-700 tabular-nums">dont échues : {formatMontant(s.encours.montantEchu)}</p>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-muted-foreground">Cautions actives</dt><dd className="font-medium tabular-nums">{s.actives}</dd></div>
          <div><dt className="text-muted-foreground">Actions à mener</dt><dd className="font-medium tabular-nums">{s.actionsAMener}</dd></div>
          <div><dt className="text-muted-foreground">En attente de la banque</dt><dd className="font-medium tabular-nums">{s.enAttente}</dd></div>
          {s.aRattacher > 0 && (
            <div><dt className="text-muted-foreground">À rattacher</dt><dd className="font-medium tabular-nums">{s.aRattacher}</dd></div>
          )}
        </dl>
        {s.appelees.nombre > 0 && (
          <p className="rounded-md bg-destructive/10 p-2 text-sm font-medium text-destructive tabular-nums">
            {s.appelees.nombre} caution{s.appelees.nombre > 1 ? 's' : ''} appelée{s.appelees.nombre > 1 ? 's' : ''} : {formatMontant(s.appelees.montant)}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function RetourBanques() {
  return (
    <Link href={lienBanque()} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Toutes les banques
    </Link>
  )
}

function DetailBanque({ banque, aujourdHui, peutGerer }: { banque: BanqueRapport; aujourdHui: Date; peutGerer: boolean }) {
  const s = syntheseBanque(banque.cautions, aujourdHui)
  const lignes = ordonnerCautions(banque.cautions, aujourdHui)

  return (
    <div className="space-y-4">
      <RetourBanques />
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-xl">
              {banque.nom}
              {!banque.actif && <Badge variant="secondary" className="ml-2 align-middle">Archivée</Badge>}
            </CardTitle>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {banque.gestionnaireNom && <li className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" aria-hidden />{banque.gestionnaireNom}</li>}
              {banque.gestionnaireTelephone && <li className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" aria-hidden />{banque.gestionnaireTelephone}</li>}
              {banque.gestionnaireEmail && <li className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" aria-hidden />{banque.gestionnaireEmail}</li>}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ExportsBanque banqueId={banque.id} />
            {peutGerer && <FicheBanqueDialog banque={banque} />}
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
            <div><dt className="text-muted-foreground">Encours</dt><dd className="font-semibold tabular-nums">{formatMontant(s.encours.montant)}</dd></div>
            <div><dt className="text-muted-foreground">dont échues</dt><dd className="font-semibold tabular-nums">{formatMontant(s.encours.montantEchu)}</dd></div>
            <div><dt className="text-muted-foreground">Actions à mener</dt><dd className="font-semibold tabular-nums">{s.actionsAMener}</dd></div>
            <div><dt className="text-muted-foreground">En attente de la banque</dt><dd className="font-semibold tabular-nums">{s.enAttente}</dd></div>
            <div>
              <dt className="text-muted-foreground">Appelées</dt>
              <dd className={cn('font-semibold tabular-nums', s.appelees.nombre > 0 && 'text-destructive')}>{formatMontant(s.appelees.montant)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {lignes.length === 0 ? (
        <p className="text-muted-foreground">Aucune caution active chez cette banque.</p>
      ) : (
        <ul className="divide-y rounded-md border" aria-label={`Cautions de ${banque.nom}`}>
          {lignes.map((l) => <LigneCaution key={l.caution.id} ligne={l} />)}
        </ul>
      )}
    </div>
  )
}

/** Démarche proposée par défaut dans « Démarche lancée le… ». */
function demarcheSuggeree(a: ActionCaution) {
  if (a.type === 'en-attente') return a.demarche
  return a.type === 'mainlevee' ? 'MAINLEVEE' as const : 'PROROGATION' as const
}

function LigneCaution({ ligne }: { ligne: LigneBanque<CautionRapport> }) {
  const { caution: c, action } = ligne
  const rattachement = c.marche
    ? { href: `/marches/${c.marche.id}`, libelle: `Marché ${c.marche.numero}`, objet: c.marche.objet, autorite: c.marche.autoriteContractanteNom }
    : c.opportunite
      ? { href: `/opportunites/${c.opportunite.id}`, libelle: `Opportunité ${c.opportunite.reference ?? ''}`.trim(), objet: c.opportunite.objet, autorite: c.opportunite.autoriteContractante }
      : null
  const alerte = action.type === 'suivi-appel' || (action.type === 'prorogation' && action.urgente) || (action.type === 'mainlevee' && action.statutACorriger)

  return (
    <li className="grid gap-2 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/cautions/${c.id}`} className="font-medium hover:underline">{c.reference}</Link>
          <CautionBadge variant="type" value={c.type} size="sm" />
          <CautionBadge variant="statut" value={c.statut} size="sm" />
        </div>
        {rattachement ? (
          <p className="text-sm text-muted-foreground">
            <Link href={rattachement.href} className="hover:underline">{rattachement.libelle}</Link>
            {' — '}{rattachement.objet}
            <span className="block">{rattachement.autorite}</span>
          </p>
        ) : (
          <p className="text-sm text-amber-700">Sans marché ni opportunité</p>
        )}
      </div>
      <div className="text-sm tabular-nums">
        <span className="font-medium">{formatMontant(c.montant)}</span>
        <span className="block text-muted-foreground">Échéance {formatDateCourt(c.dateEcheance)}</span>
      </div>
      <div className="text-sm">
        <span className={cn('font-medium', alerte && 'text-destructive', action.type === 'aucune' && 'text-muted-foreground font-normal')}>
          {libelleAction(action)}
        </span>
        {action.type === 'en-attente' && (
          <span className="block text-xs text-muted-foreground">Démarche du {formatDateCourt(action.depuis)}</span>
        )}
        {action.type !== 'en-attente' && c.demarcheDate && (
          <span className="block text-xs font-medium text-amber-700">À relancer : démarche du {formatDateCourt(c.demarcheDate)} sans réponse</span>
        )}
        {ligne.aTraiter && <span className="block text-xs text-muted-foreground">Dans « À traiter »</span>}
      </div>
      <PieceMainlevee caution={c} />
      <div className="md:justify-self-end">
        {estNonSoldee(c.statut) && (
          <ActionsRapidesCaution id={c.id} reference={c.reference} demarcheSuggeree={demarcheSuggeree(action)} />
        )}
      </div>
    </li>
  )
}

/** Pièce de mainlevée attendue : ✓ avec lien vers le document, sinon « pièce manquante ». */
function PieceMainlevee({ caution }: { caution: CautionRapport }) {
  const { attendue, documentId } = pieceDeMainlevee(caution)
  return (
    <div className="text-sm">
      <span className="block text-xs text-muted-foreground">{libellePiece(attendue)}</span>
      {documentId ? (
        <Link href={`/documents/${documentId}`} className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline">
          <Check className="h-4 w-4" aria-hidden />
          Pièce présente
        </Link>
      ) : (
        <span className="font-medium text-amber-700">Pièce manquante</span>
      )}
    </div>
  )
}
