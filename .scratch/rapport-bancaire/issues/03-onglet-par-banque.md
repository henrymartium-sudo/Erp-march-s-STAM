# 03 — Onglet « Par banque »

**What to build:** sur la page Cautions, un onglet « Par banque » (« Liste » reste par défaut) : une carte par banque (encours dont échues, cautions actives, actions à mener, cautions appelées en rouge) ; en ouvrant une banque, ses cautions non libérées, ordonnées (appelées, prorogations urgentes, statuts à corriger, à rattacher, puis échéance), avec marché ou opportunité, autorité contractante et action proposée. Onglet et banque dans l'URL. Fiche banque modifiable depuis sa carte (ADMIN). Message « Aucune caution active chez cette banque ». Réservé ADMIN et AVANCE, refus par lien direct pour les autres.

**Blocked by:** 01, 02

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/cautions-banque.spec.ts` (encours, appelées disjointes, actions des cartes = lignes caution de « À traiter », ordre) ; aperçu sur la base de test (skill apercu) à 1920, 768 et 375.

**File scope:** `app/(dashboard)/cautions/**`, `components/cautions/**`, `components/banques/**`, `lib/cautions/**`, `lib/actions/**`, `tests/unit/**`

**Skills to use:** tdd, disciplined-execution, impeccable, apercu

- [ ] Invariants : encours et appelées disjoints ; somme des actions des cartes = lignes caution de « À traiter »
- [ ] Lien direct vers une banque ; refus pour EXPLOITATION et VISITEUR, y compris par l'URL
- [ ] Responsive 1920 / 768 / 375, navigation au clavier
