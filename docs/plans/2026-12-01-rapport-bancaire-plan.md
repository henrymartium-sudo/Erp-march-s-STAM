# Plan — Rapport bancaire : les cautions par banque

Sources : spec `docs/plans/2026-12-01-rapport-bancaire-spec.md`, `DOMAINE.md`, `docs/adr/0001` à `0003`. Branche locale `feat/rapport-bancaire`. Tickets détaillés : `.scratch/rapport-bancaire/issues/01` à `09` (chaque ticket porte sa commande de vérification, son périmètre de fichiers et ses skills). Journal d'exécution : `docs/plans/2026-12-01-rapport-bancaire-plan.journal.md` (créé à la première tâche).

**Exécution : `disciplined-execution`**, une tâche par session, clôture automatique (section « Clôture automatique » du `CLAUDE.md`).

Drapeaux : Migration → tâche 08 (répétition sur une copie des vraies données, annulation testée, avant la migration réelle) et tâche 09 (idem pour la migration de retrait) ; Geste distant → tâches 08 et 09 (ARRÊT, feu vert d'Abel par geste, `production-steps.md` lu en entier, jamais délégué). Indépendance : à trancher par Abel (07 n'a aucun fichier commun avec 03 à 06). Plafond : non (9 tâches, un seul sous-système).

Hors drapeaux, à signaler : le dépôt est public — le tableau de regroupement (tâches 07 et 08) ne doit jamais y entrer ; la tâche 02 applique la migration 1 sur la base de test seulement.

## Décisions

D1-D6, T1-T2 (`DOMAINE.md`), Q1-Q5 (ADR 0001-0003 et `DOMAINE.md`), seuils 30 et 7 jours = constantes existantes, droits : onglet ADMIN et AVANCE, fiche banque ADMIN.

## Inventaire

### 1. Skills retenus

| Domaine | Skills | Pourquoi | Disponible (vérifié) |
|---|---|---|---|
| Interface | `impeccable`, `apercu` | onglet, cartes, liste ; aperçu sur la base de test | oui (liste de la session) |
| Parcours utilisateur | `apercu` | lecture par Abel avant la mise en production | oui |
| Base de données | `base-test`, `disciplined-execution` (production-steps) | migration sur base locale, répétition, gestes distants | oui |
| Tests | `tdd`, `base-test` | règles des cautions en unitaire ; un parcours de bout en bout | oui |
| Revues | `disciplined-execution` (revue de ticket) | revue indépendante en fin de ticket | oui |
| Bibliothèques | `context7-cli` | Prisma, ExcelJS, @react-pdf/renderer | oui |

### 2. Données par page

| Page | Lit | Écrit | Rôles autorisés |
|---|---|---|---|
| Cautions, onglet « Par banque » | `banques.*`, `cautions.montant`, `cautions.statut`, `cautions.dateEcheance`, `cautions.type`, `cautions.banqueId`, `cautions.demarcheType`, `cautions.demarcheDate`, `marches.numero`, `marches.objet`, `marches.statut`, `marches.autoriteContractanteNom`, `opportunites.reference`, `opportunites.objet`, `opportunites.autoriteContractante`, `documents.type`, `documents.deleted` | `banques.*` (ADMIN), `cautions.statut`, `cautions.dateEcheance`, `cautions.demarcheType`, `cautions.demarcheDate`, `audit_logs` | ADMIN, AVANCE |
| Formulaire de caution | `banques.nom`, `banques.actif` | `cautions.banqueId`, `cautions.banqueNom` (jusqu'à la tâche 09) | ADMIN, AVANCE |
| Documents, fiche opportunité | `documents.opportuniteId`, `documents.type` | `documents.opportuniteId`, `documents.type` | rôles existants de la page Documents |
| Tableau de bord, « À traiter » | mêmes champs caution que l'onglet | — | rôles existants |

Champs nouveaux (`banques.*`, `cautions.banqueId`, `cautions.demarcheType`, `cautions.demarcheDate`, `documents.opportuniteId`) : créés par la tâche 02. Champ écrit par plusieurs pages : `cautions.statut` et `cautions.dateEcheance` (formulaire complet et boutons rapides) — tous leurs écrivains doivent effacer la démarche (tâche 04).

### 3. Migrations prévues

- Tâche 02 : migration 1, additive (base de test).
- Tâche 07 : reprise de données (regroupement), script avec simulation.
- Tâche 08 : migration 1 et reprise en production, après répétition et sauvegarde.
- Tâche 09 : migration 2, retrait (`banqueNom`, `banqueContact`, lien obligatoire).

### 4. Gestes distants prévus

- Tâche 08 : sauvegarde, migration de production, écriture du regroupement, push et fusion sur `main` (déploiement automatique).
- Tâche 09 : sauvegarde, migration de retrait, push et fusion.

## Tâches

1. **01 — Module des cautions.** Bloquée par : —.
2. **02 — Banques : migration additive, fiche et sélecteur.** Bloquée par : —.
3. **03 — Onglet « Par banque ».** Bloquée par : 01, 02.
4. **04 — Démarches et corrections rapides.** Bloquée par : 03.
5. **05 — Pièces de mainlevée.** Bloquée par : 02, 03.
6. **06 — Exports et parcours de bout en bout.** Bloquée par : 03, 04, 05.
7. **07 — Regroupement des noms de banque.** Bloquée par : 02.
8. **08 — Mise en production.** Bloquée par : 01 à 07. ARRÊT MANUEL avant chaque geste distant.
9. **09 — Migration de retrait.** Bloquée par : 08 et la validation de l'écran en production. ARRÊT MANUEL avant chaque geste distant.

### Corrections issues de la revue de fin de ticket 06 (feu vert d'Abel donné le 2026-12-01 ; C1 = règle b ; faites)

Revue : `4257216..f67812a`, CORRECTIONS REQUISES, 0 critique, 3 importants, 16 mineurs (rapport hors dépôt, mineurs en dette au journal).

- **C1 — Libération d'une caution de soumission** (`lib/actions/cautions.ts:marquerCautionLiberee` ; `lib/validations/caution.ts:96` et `:141`). Le bouton « Marquer libérée » libère toute caution, le formulaire refuse une soumission libérée sans opportunité, la création refuse toute soumission libérée ; le PRD prévoit la mainlevée d'une soumission rattachée à un marché. Règle à trancher par Abel, puis l'inscrire dans DOMAINE.md et l'appliquer aux trois écrivains. Vérification : test unitaire d'une seule règle appelée par les trois.
- **C2 — Noms réels de banques dans un test** (`tests/unit/banques.spec.ts:44-79`). Dépôt public (ADR 0003) : remplacer par des noms fictifs. Vérification : plus aucun nom réel de banque dans les tests, test vert.
- **C3 — Effacement de la démarche prouvé seulement par recherche de texte** (`tests/unit/cautions-demarche.spec.ts:114`). Ajouter au parcours `tests/cautions/rapport-bancaire.spec.ts` : démarche notée puis effacée par le formulaire complet, lignes d'audit, refus d'une caution soldée et d'une échéance passée, refus EXPLOITATION/VISITEUR. Vérification : parcours vert sur la base de test.

### Corrections issues de la revue de fin de ticket 07 (feu vert d'Abel donné le 2026-12-01 ; faites)

Ticket 07 clos (validation d'Abel, 2026-12-01) ; suite lente reportée à la fin du ticket 08.

Revue : `f916fc8..1b860db`, CORRECTIONS REQUISES, 0 critique, 3 importants, 11 mineurs (rapport hors dépôt, mineurs en dette au journal).

- **C4 — Champs de la fiche non contrôlés** (`lib/banques/regroupement.ts:67-75`, `scripts/banques/regrouper.ts:99-106`). Le tableau accepte un e-mail invalide ou trop long que `banqueSchema` refuse ; la fiche ne s'enregistre plus ensuite depuis l'interface. Construire la ligne du tableau à partir de `banqueSchema`. Vérification : test unitaire « e-mail invalide / nom trop long refusés ».
- **C5 — Délai de transaction par défaut (5 s)** (`scripts/banques/regrouper.ts:93`). Contre la base distante, trois allers-retours par groupe peuvent dépasser 5 s : l'écriture serait annulée en production. Passer `timeout` et `maxWait` explicites. Vérification : relecture du code ; mesure réelle à la répétition du ticket 08.
- **C6 — Garde « tableau hors dépôt » non testée** (`scripts/banques/regrouper.ts:33-35`). Angles morts : dossier du dépôt nommé `..x`, lien ou jonction non résolu. Extraire la garde en fonction pure (chemins résolus par `realpath`), tests unitaires des deux angles. Vérification : unitaire vert.

Fin de ticket (revue indépendante, suite lente) : après la tâche 06 (fonctionnalité complète), après la tâche 08, après la tâche 09.
