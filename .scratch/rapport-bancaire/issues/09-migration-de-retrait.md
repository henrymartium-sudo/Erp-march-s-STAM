# 09 — Migration de retrait

**What to build:** une fois l'écran validé en production par Abel : le lien caution → banque devient obligatoire, `banqueNom` et `banqueContact` sont retirés de tout le code (13 fichiers au 2026-12-01) puis du schéma (migration 2), avec répétition sur copie et sauvegarde avant.

**Blocked by:** 08, et la validation de l'écran en production par Abel

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts` (suite unitaire complète) ; aucune occurrence de `banqueNom` ni `banqueContact` dans le code hors migrations.

**File scope:** `prisma/**`, `lib/**`, `components/**`, `app/**`, `types/**`, `tests/**`, `ARCHITECTURE.md`

**Skills to use:** tdd, disciplined-execution, base-test

- [ ] Aucune caution sans banque avant la migration (vérifié en production)
- [ ] Sauvegarde avant ; feu vert d'Abel avant la migration distante
