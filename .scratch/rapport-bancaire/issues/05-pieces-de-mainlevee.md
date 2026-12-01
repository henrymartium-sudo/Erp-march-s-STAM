# 05 — Pièces de mainlevée

**What to build:** un document peut être déposé sur une opportunité, et se voit sur la fiche opportunité et dans la page Documents. Les types « PV d'ouverture » et « PV de réception définitive » se choisissent au dépôt. Dans la liste d'une banque, chaque caution montre sa pièce attendue : ✓ avec lien si un document non supprimé du bon type existe (PV d'ouverture sur l'opportunité ou le marché ; PV de réception définitive sur le marché), sinon « pièce manquante ».

**Blocked by:** 02, 03

**Status:** ready-for-agent

**Verification command:** `npx tsc --noEmit && npx playwright test -c playwright.unit.config.ts tests/unit/cautions-piece.spec.ts tests/unit/documents-lien.spec.ts tests/unit/documents-filtres.spec.ts`

**File scope:** `lib/cautions/**`, `lib/actions/**`, `lib/utils/**`, `lib/validations/**`, `components/documents/**`, `components/opportunites/**`, `components/cautions/**`, `app/(dashboard)/documents/**`, `app/(dashboard)/opportunites/**`, `app/(dashboard)/cautions/**`, `tests/unit/**`

**Skills to use:** tdd, disciplined-execution, impeccable

- [ ] Un PV d'ouverture sur l'opportunité vaut pour toutes ses cautions
- [ ] Un « PV de réception » général ne vaut pas PV de réception définitive
- [ ] Un document supprimé ne compte pas
