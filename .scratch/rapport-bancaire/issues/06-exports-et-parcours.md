# 06 — Exports et parcours de bout en bout

**What to build:** pour une banque : tableau de travail interne en Excel (toutes les colonnes) ; rapport gestionnaire en PDF et Excel (en-tête STAM, banque, gestionnaire, date ; cautions non soldées ; appelées en section séparée ; pied = encours et nombre de mainlevées et prorogations demandées ; ni note, ni statut interne, ni pièce manquante). Réservé ADMIN et AVANCE. Plus le parcours de bout en bout : onglet, banque, export du rapport, refus VISITEUR.

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/cautions-rapport.spec.ts` (encours carte = total rapport), puis le parcours `tests/cautions/rapport-bancaire.spec.ts` lancé par le skill base-test.

**File scope:** `lib/actions/**`, `lib/cautions/**`, `lib/pdf/**`, `app/api/exports/**`, `app/api/exports-pdf/**`, `components/cautions/**`, `app/(dashboard)/cautions/**`, `tests/unit/**`, `tests/cautions/**`, `tests/helpers/**`

**Skills to use:** tdd, disciplined-execution, base-test, context7-cli (ExcelJS, @react-pdf/renderer)

- [ ] Total du pied du rapport = encours de la carte
- [ ] Aucune colonne interne dans le rapport gestionnaire
- [ ] Parcours vert sur la base de test, données `[E2E…]` nettoyées
