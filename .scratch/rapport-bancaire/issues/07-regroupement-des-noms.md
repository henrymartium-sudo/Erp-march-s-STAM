# 07 — Regroupement des noms de banque

**What to build:** une fonction pure propose des groupes à partir des noms saisis (casse, accents, espaces, ponctuation, sigles) et le premier contact non vide à reprendre. Un script l'exécute en simulation (aucune écriture ; tableau proposé écrit HORS dépôt, chemin passé en argument) puis, avec un drapeau explicite et le tableau validé, crée les banques et remplit les liens. Garde : refuse d'écrire sans tableau validé.

**Blocked by:** 02

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/banques-regroupement.spec.ts`, puis simulation et écriture sur la base de test (skill base-test) : toutes les cautions rattachées ensuite.

**File scope:** `lib/banques/**`, `scripts/banques/**`, `tests/unit/**`

**Skills to use:** tdd, disciplined-execution, base-test

- [ ] Variantes regroupées, noms distincts non fusionnés
- [ ] Simulation sans aucune écriture ; tableau jamais dans le dépôt
- [ ] Après écriture : aucune caution sans banque
