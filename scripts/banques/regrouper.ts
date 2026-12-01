/**
 * Regroupement des noms de banque saisis sur les cautions (ADR 0001 et 0003).
 *
 * Simulation (aucune écriture en base) — écrit le tableau proposé, HORS dépôt :
 *   npx tsx scripts/banques/regrouper.ts --tableau <chemin hors dépôt>.json
 *
 * Écriture — après relecture du tableau et passage de "valide" à true :
 *   npx tsx scripts/banques/regrouper.ts --ecrire --tableau <chemin>.json
 *
 * La base visée est celle de DATABASE_URL : charger .env.test pour la base de test.
 * Le tableau contient de vrais noms de banques et de contacts : jamais dans le dépôt (dépôt public).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { cleNomBanque, proposerRegroupement, repartirContact, verifierTableau } from '../../lib/banques/regroupement'
import { AUDIT_ACTION, AUDIT_ENTITY } from '../../lib/audit/constants'
import { estDansLeDepot } from './chemin-tableau'

const RACINE_DEPOT = resolve(__dirname, '..', '..')

function arreter(message: string): never {
  console.error(`ARRÊT : ${message}`)
  process.exit(1)
}

function lireArguments() {
  const args = process.argv.slice(2)
  const i = args.indexOf('--tableau')
  const chemin = i >= 0 ? args[i + 1] : undefined
  if (!chemin) arreter('chemin du tableau manquant (--tableau <chemin hors dépôt>.json)')
  const absolu = resolve(chemin)
  if (estDansLeDepot(absolu, RACINE_DEPOT)) arreter(`le tableau doit être hors du dépôt, dans un dossier existant (reçu : ${absolu})`)
  return { tableau: absolu, ecrire: args.includes('--ecrire') }
}

function hoteBase(url: string | undefined): string {
  if (!url) arreter('DATABASE_URL absente')
  const u = new URL(url)
  return `${u.hostname}:${u.port || '5432'}`
}

async function main() {
  const { tableau, ecrire } = lireArguments()
  const base = hoteBase(process.env.DATABASE_URL)
  console.log(`Base visée : ${base} — mode ${ecrire ? 'ÉCRITURE' : 'simulation (aucune écriture)'}`)

  const local = base.startsWith('127.0.0.1') || base.startsWith('localhost')
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: local ? false : { rejectUnauthorized: true } })
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

  try {
    const cautions = await prisma.caution.findMany({
      where: { banqueId: null },
      select: { id: true, banqueNom: true, banqueContact: true },
      orderBy: { createdAt: 'asc' },
    })
    const banques = await prisma.banque.findMany({ select: { id: true, nom: true } })
    const banqueParCle = new Map(banques.map((b) => [cleNomBanque(b.nom), b]))
    console.log(`Cautions sans banque : ${cautions.length} ; banques déjà en fiche : ${banques.length}`)

    if (!ecrire) {
      if (existsSync(tableau)) arreter(`le tableau existe déjà, il n'est pas écrasé : ${tableau}`)
      const groupes = proposerRegroupement(cautions).map((g) => ({
        nom: banqueParCle.get(cleNomBanque(g.nom))?.nom ?? g.nom,
        variantes: g.variantes,
        cautionIds: g.cautionIds,
        banqueExistanteId: banqueParCle.get(cleNomBanque(g.nom))?.id ?? null,
        contactSaisi: g.contact,
        ...repartirContact(g.contact),
      }))
      writeFileSync(tableau, JSON.stringify({ valide: false, base, genereLe: new Date().toISOString(), groupes }, null, 2), 'utf8')
      console.log(`${groupes.length} groupe(s) proposé(s) pour ${cautions.length} caution(s). Tableau : ${tableau}`)
      console.log('Relire le tableau, corriger noms et contacts si besoin, passer "valide" à true, puis relancer avec --ecrire.')
      return
    }

    if (!existsSync(tableau)) arreter(`tableau introuvable : ${tableau}`)
    const verdict = verifierTableau(JSON.parse(readFileSync(tableau, 'utf8')), cautions.map((c) => c.id))
    if (!verdict.ok) arreter('tableau refusé, rien n\'est écrit :\n- ' + verdict.erreurs.join('\n- '))

    const idsBanques = new Set(banques.map((b) => b.id))
    for (const g of verdict.groupes) {
      if (g.banqueExistanteId) {
        if (!idsBanques.has(g.banqueExistanteId)) arreter(`banque existante introuvable pour « ${g.nom} » (${g.banqueExistanteId})`)
      } else if (banqueParCle.has(cleNomBanque(g.nom))) {
        arreter(`« ${g.nom} » existe déjà en fiche : renseigner banqueExistanteId au lieu d'en créer une seconde`)
      }
    }

    const bilan = await prisma.$transaction(async (tx) => {
      let creees = 0
      let rattachees = 0
      for (const g of verdict.groupes) {
        let banqueId = g.banqueExistanteId ?? null
        if (!banqueId) {
          const b = await tx.banque.create({
            data: {
              nom: g.nom.trim(),
              gestionnaireNom: g.gestionnaireNom?.trim() || null,
              gestionnaireTelephone: g.gestionnaireTelephone?.trim() || null,
              gestionnaireEmail: g.gestionnaireEmail?.trim() || null,
            },
          })
          banqueId = b.id
          creees++
          await tx.auditLog.create({
            data: {
              action: AUDIT_ACTION.CREATE,
              entityType: AUDIT_ENTITY.BANQUE,
              entityId: b.id,
              metadata: { nom: b.nom, source: 'regroupement des noms (scripts/banques/regrouper.ts)', cautions: g.cautionIds.length },
            },
          })
        }
        // banqueNom et banqueContact restent intacts : retour arrière possible jusqu'à la migration 2 (ADR 0001).
        const r = await tx.caution.updateMany({ where: { id: { in: g.cautionIds }, banqueId: null }, data: { banqueId } })
        if (r.count !== g.cautionIds.length) throw new Error(`« ${g.nom} » : ${r.count} caution(s) rattachée(s) sur ${g.cautionIds.length} attendue(s)`)
        rattachees += r.count
      }
      const restantes = await tx.caution.count({ where: { banqueId: null } })
      if (restantes !== 0) throw new Error(`${restantes} caution(s) encore sans banque après rattachement`)
      return { creees, rattachees }
    }, { maxWait: 10_000, timeout: 120_000 }) // base distante : le délai par défaut (5 s) annulerait tout en production
    console.log(`Écriture faite : ${bilan.creees} banque(s) créée(s), ${bilan.rattachees} caution(s) rattachée(s), 0 caution sans banque.`)
  } finally {
    await prisma.$disconnect()
    await pool.end()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
