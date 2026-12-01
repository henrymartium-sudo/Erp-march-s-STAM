# 02 — Banques : migration additive, fiche et sélecteur

**What to build:** la migration 1 complète de l'ADR 0003 (table des banques, lien facultatif caution → banque, type et date de démarche, rattachement facultatif document → opportunité avec contrainte « opportunité ou marché », types « PV d'ouverture » et « PV de réception définitive »), appliquée sur la base de test seulement. L'ADMIN crée, modifie, archive une banque (action serveur, rôle vérifié, audit). Le formulaire de caution propose la liste des banques actives et écrit le lien, en continuant de remplir `banqueNom` pour l'ancien code.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/banques.spec.ts tests/unit/cautions-schema.spec.ts`, puis `npx prisma migrate status` avec `.env.test` chargé (skill base-test) : migration appliquée sur la base locale.

**File scope:** `prisma/**`, `lib/banques/**`, `lib/actions/**`, `lib/validations/**`, `components/cautions/**`, `components/banques/**`, `types/**`, `tests/unit/**`

**Skills to use:** tdd, disciplined-execution, base-test, context7-cli (Prisma)

- [ ] Migration purement additive : aucun DROP, aucun champ rendu obligatoire
- [ ] Nom de banque unique ; banque avec cautions archivable, non supprimable
- [ ] AVANCE, EXPLOITATION, VISITEUR refusés sur création, modification, archivage
- [ ] Le formulaire de caution n'offre que des banques actives
