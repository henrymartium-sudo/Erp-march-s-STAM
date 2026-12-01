# 01 — Module des cautions (préparation du code)

**What to build:** les règles des cautions vivent dans un module unique de fonctions pures : groupes de statuts (active, non soldée, soldée), « caution encore nécessaire » (déplacée du tableau de bord), action proposée (règle de DOMAINE.md, sans démarche ni pièce à ce stade). « À traiter » du tableau de bord l'importe : on y lit « Prorogation » au lieu de « Renouveler », et une caution sans rattachement y est « à rattacher » sans action. Les neuf consommateurs de « caution active » importent la même définition.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/cautions-regles.spec.ts tests/unit/tableau-de-bord-a-traiter.spec.ts tests/unit/tableau-de-bord-voyants.spec.ts`

**File scope:** `lib/cautions/**`, `lib/tableau-de-bord/**`, `lib/actions/**`, `lib/alertes/**`, `lib/utils/filters.ts`, `app/(dashboard)/cautions/**`, `components/marches/**`, `components/opportunites/**`, `tests/unit/**`

**Skills to use:** tdd, disciplined-execution

- [ ] Tests : exhaustivité des groupes de statuts, caution active définition unique, action proposée pour chaque ligne de la table de règles (hors démarche et pièce), seuils uniques
- [ ] « À traiter » affiche « Prorogation » ; caution sans rattachement = « à rattacher », aucune action
- [ ] Aucun littéral de statut caution « ACTIVE » hors du module (recherche dans le code)
