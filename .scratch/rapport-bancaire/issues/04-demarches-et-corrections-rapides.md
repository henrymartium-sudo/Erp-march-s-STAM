# 04 — Démarches et corrections rapides

**What to build:** depuis la ligne d'une caution : « Démarche lancée le… » (prorogation ou mainlevée, date), « Marquer libérée », « Nouvelle échéance ». Une démarche notée met la caution « en attente de la banque » : elle sort des actions à mener et de « À traiter », apparaît au compteur de la carte, et redevient une action à 7 jours de l'échéance. Toute saisie de réponse (nouvelle échéance, changement de statut) efface la démarche. Chaque note et chaque effacement écrivent une ligne d'audit.

**Blocked by:** 03

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/cautions-demarche.spec.ts tests/unit/tableau-de-bord-a-traiter.spec.ts`

**File scope:** `lib/cautions/**`, `lib/actions/**`, `lib/tableau-de-bord/**`, `lib/validations/**`, `components/cautions/**`, `app/(dashboard)/cautions/**`, `tests/unit/**`

**Skills to use:** tdd, disciplined-execution, impeccable

- [ ] Invariants : à mener et en attente disjoints ; action identique tableau de bord / rapport
- [ ] Relance à 7 jours de l'échéance (constante existante)
- [ ] Effacement par toute action serveur qui change échéance ou statut, y compris le formulaire complet
