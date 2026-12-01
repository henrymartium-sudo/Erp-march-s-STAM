# Domaine — ERP Marchés STAM

Périmètre actuel : cautions et rapport bancaire (PRD « Rapport bancaire : les cautions par banque », `docs/PRD.md`).

Dernière validation par Abel : 2026-12-01 (registre et amendements du PRD validés tels quels).

## Glossaire

| Terme | Sens dans ce projet |
|---|---|
| Caution | Garantie émise par une banque pour STAM : soumission, capacité financière (= attestation de capacité de financement), bonne exécution, avance de démarrage, retenue de garantie. Rattachée à une opportunité OU à un marché. |
| Banque | Entrée de la liste fermée des banques (fiche : nom unique, gestionnaire de compte et ses coordonnées). Remplace le nom et le contact saisis librement sur chaque caution. Une banque qui a des cautions s'archive, elle ne se supprime pas. |
| Gestionnaire de compte | Interlocuteur de STAM à la banque ; destinataire du rapport gestionnaire. |
| Prorogation | Demande à la banque de repousser l'échéance d'une caution encore nécessaire. Mot unique : remplace « Renouveler ». |
| Mainlevée | Demande à la banque de lever une caution qui n'est plus nécessaire, sur présentation d'une pièce. |
| Pièce de mainlevée | PV d'ouverture (soumission, capacité financière), rangé sur l'opportunité ou le marché ; PV de réception définitive (bonne exécution, avance de démarrage, retenue de garantie), type de document distinct du « PV de réception » général. |
| Démarche en attente | Prorogation ou mainlevée demandée à une date saisie, sans réponse de la banque encore saisie. |
| Statut à corriger | Caution échue, plus nécessaire, encore « active » : donnée à nettoyer. |
| À rattacher | Caution sans opportunité ni marché : aucune action proposée tant qu'elle n'est pas rattachée. |
| Rapport gestionnaire | Export PDF + Excel limité à une banque, sans information interne, remis au gestionnaire de compte. |

## Registre des notions chiffrées

### Caution non soldée
- **Définition** : caution encore engagée à la banque.
- **Formule** : statut ∈ {ACTIVE, EXPIREE}
- **Périmètre** : toutes cautions, rattachées ou non
- **Date de référence** : —
- **Unité** : —
- **Source** : décision D2, Abel, 2026-12-01
- **Fonction propriétaire** : `lib/cautions/regles.ts:STATUTS_CAUTION_NON_SOLDEE`
- **Consommateurs** : encours d'une banque, rapport gestionnaire
- **Invariants** : groupe défini une seule fois, typé par l'énumération — test : `exhaustivité des groupes de statuts caution`

### Caution active
- **Définition** : caution au statut « active ».
- **Formule** : statut = ACTIVE
- **Périmètre** : toutes cautions
- **Date de référence** : —
- **Unité** : —
- **Source** : existant ; décision D3, 2026-12-01 (une seule définition)
- **Fonction propriétaire** : `lib/cautions/regles.ts:STATUT_CAUTION_ACTIVE`, `estCautionActive`
- **Consommateurs** : page Cautions (`app/(dashboard)/cautions/page.tsx`), analyses (`lib/actions/analytics.ts`), exports (`lib/actions/exports.ts`), section cautions du marché (`components/marches/marche-cautions-section.tsx`) et de l'opportunité (`components/opportunites/cautions-section.tsx`), statuts (`lib/actions/statuts.ts`), filtres (`lib/utils/filters.ts`), alertes (`lib/actions/alertes.ts`, `lib/actions/alertes-manuelles.ts`, `lib/alertes/engine/cron-processor.ts`)
- **Invariants** : tous les consommateurs importent la même définition — test : `caution active, définition unique`

### Encours d'une banque
- **Définition** : montant total des cautions non soldées de cette banque.
- **Formule** : Σ montant des cautions non soldées de la banque ; affiché avec « dont échues »
- **Périmètre** : cautions non soldées ; exclut LIBEREE et APPELEE
- **Date de référence** : date du jour (pour « dont échues » : dateEcheance < aujourd'hui)
- **Unité** : XOF
- **Source** : décision D2, Abel, 2026-12-01 (la banque garde l'engagement jusqu'à la mainlevée — usage, non sourcé)
- **Fonction propriétaire** : `lib/cautions/banque.ts:encoursBanque` ; pied du rapport : `lib/cautions/rapport.ts:rapportGestionnaire` (qui l'appelle)
- **Consommateurs** : carte banque, rapport gestionnaire (pied de page)
- **Invariants** : total du pied du rapport = encours de la carte — test : `encours carte = total rapport`

### Cautions appelées d'une banque
- **Définition** : montant total des cautions appelées par le bénéficiaire.
- **Formule** : Σ montant des cautions au statut APPELEE de la banque
- **Périmètre** : statut APPELEE ; hors encours
- **Date de référence** : —
- **Unité** : XOF
- **Source** : trou n° 1, Abel, 2026-12-01
- **Fonction propriétaire** : `lib/cautions/banque.ts:appeleesBanque`
- **Consommateurs** : carte banque (en rouge), rapport gestionnaire (section séparée)
- **Invariants** : une caution est soit dans l'encours, soit dans les appelées, jamais les deux — test : `encours et appelées disjoints`

### Caution encore nécessaire
- **Définition** : caution dont l'offre est en cours, ou dont le marché n'est ni terminé ni libéré de ses garanties.
- **Formule** : existante
- **Périmètre** : caution rattachée ; une caution sans rattachement relève de « à rattacher »
- **Date de référence** : —
- **Unité** : —
- **Source** : tableau de bord, verdicts du 2026-11-12 ; trou n° 2, 2026-12-01
- **Fonction propriétaire** : `lib/cautions/regles.ts:cautionEncoreNecessaire`
- **Consommateurs** : « À traiter », voyants du tableau de bord, rapport bancaire
- **Invariants** : —

### Action proposée
- **Définition** : démarche que l'outil propose pour une caution.
- **Formule** : sans rattachement → « à rattacher », aucune action ; marché « exécuté, en attente des garanties » non libéré → mainlevée (active ou expirée) ; encore nécessaire et échéance ≤ seuil de prorogation (ou échue) → prorogation (urgente si échue) ; plus nécessaire → mainlevée, active ou expirée (active échue → « statut à corriger » en plus). Une caution expirée reste engagée chez la banque tant que la demande de mainlevée avec le PV de réception n'est pas envoyée (Abel, 2026-12-01) ; appelée → suivi de l'appel ; sinon aucune. Pièce de mainlevée selon le type. Démarche en attente → aucune action tant que l'échéance est à plus du seuil de relance.
- **Périmètre** : toutes cautions non libérées
- **Date de référence** : dateEcheance, date du jour
- **Unité** : —
- **Source** : D1 (règle du tableau de bord), D5 (pas de correction d'action : on corrige la donnée), D6, trous 1 et 2 — Abel, 2026-12-01
- **Fonction propriétaire** : `lib/cautions/regles.ts:actionProposee` (démarche en attente comprise) ; pièce de mainlevée : `lib/cautions/piece.ts:pieceDeMainlevee`
- **Consommateurs** : « À traiter » du tableau de bord, rapport bancaire (onglet « Par banque », exports)
- **Invariants** : une caution a la même action dans « À traiter » et dans le rapport — test : `action identique tableau de bord / rapport`

### Démarche en attente
- **Définition** : prorogation ou mainlevée demandée à une date saisie, sans réponse saisie.
- **Formule** : type de démarche (prorogation ou mainlevée) et date de démarche saisis sur la caution ; les deux s'effacent à la saisie de la réponse (nouvelle échéance ou changement de statut) ; l'historique est dans le journal d'audit (Q3, Abel, 2026-12-01)
- **Périmètre** : cautions non soldées
- **Date de référence** : date de démarche
- **Unité** : —
- **Source** : D5 et D6, Abel, 2026-12-01
- **Fonction propriétaire** : `lib/cautions/regles.ts:demarcheEnAttente`, `reponseBanqueSaisie`
- **Consommateurs** : carte banque (« en attente de la banque »), « À traiter », rapport
- **Invariants** : une caution n'est jamais à la fois « action à mener » et « en attente » — test : `à mener et en attente disjoints`

### Actions à mener d'une banque
- **Définition** : nombre de cautions de la banque qui ont une ligne dans « À traiter » du tableau de bord (décision d'Abel, 2026-12-01, tâche 03).
- **Formule** : compte des cautions de la banque dont l'action est prorogation ou mainlevée et dont l'échéance est dans l'horizon de 30 jours ou passée ; les démarches en attente, « à rattacher » et « suivi de l'appel » n'en font pas partie
- **Périmètre** : cautions de la banque
- **Date de référence** : date du jour
- **Unité** : nombre
- **Source** : D6, Abel, 2026-12-01
- **Fonction propriétaire** : `lib/cautions/banque.ts:estLigneATraiter`, `syntheseBanque`
- **Consommateurs** : carte banque, « À traiter »
- **Invariants** : somme des cartes = nombre de lignes caution de « À traiter » — test : `actions cartes = lignes caution À traiter`

### Demandes du rapport gestionnaire
- **Définition** : prorogations et mainlevées annoncées à la banque dans le rapport gestionnaire.
- **Formule** : par caution non soldée, « Demande » = Prorogation si l'action proposée est une prorogation ou une démarche de prorogation en attente ; Mainlevée si c'est une mainlevée ou une démarche de mainlevée en attente ; vide sinon. Pied : nombre de lignes par demande. Pièce jointe annoncée seulement si une mainlevée est demandée et la pièce présente
- **Périmètre** : cautions non soldées de la banque (appelées en section séparée, sans demande)
- **Date de référence** : date du jour
- **Unité** : nombre
- **Source** : PRD (« Rapport gestionnaire ») ; lecture de « action validée » provisoire, tâche 06, 2026-12-01 — à valider par Abel
- **Fonction propriétaire** : `lib/cautions/rapport.ts:demandeGestionnaire`, `rapportGestionnaire`
- **Consommateurs** : rapport gestionnaire (PDF, Excel)
- **Invariants** : aucune colonne interne (statut, action, démarche, pièce manquante) dans le rapport — test : `aucune colonne interne`

### Libération d'une caution de soumission
- **Définition** : une caution de soumission ne passe à « libérée » que si elle est rattachée à une opportunité ; sur un marché, elle est remplacée par la caution de bonne exécution. Les autres types se libèrent toujours.
- **Formule** : statut « libérée » autorisé ⇔ type ≠ SOUMISSION ou opportunité renseignée
- **Périmètre** : tout écrivain du statut « libérée » (formulaire, création, modification, bouton « Marquer libérée ») ; une caution déjà libérée qu'on ne modifie pas n'est pas bloquée
- **Date de référence** : —
- **Unité** : —
- **Source** : décision C1, Abel, 2026-12-01 (revue de fin de ticket 06, option b)
- **Fonction propriétaire** : `lib/cautions/regles.ts:liberationAutorisee`
- **Consommateurs** : `lib/validations/caution.ts`, `lib/actions/cautions.ts` (`updateCaution`, `marquerCautionLiberee`)
- **Invariants** : une seule règle pour tous les écrivains — test : `libération d'une caution de soumission : une seule règle`

### Seuils de prorogation et de relance
- **Définition** : prorogation proposée à 30 jours de l'échéance ; démarche en attente relancée à 7 jours.
- **Formule** : 30 = `ALERTE_CAUTION_SEUILS.ATTENTION` ; 7 = `ALERTE_CAUTION_SEUILS.CRITIQUE`
- **Périmètre** : cautions non soldées
- **Date de référence** : dateEcheance
- **Unité** : jours
- **Source** : PRD (cadrage du 2026-12-01) ; D4, D6
- **Fonction propriétaire** : `lib/constants/caution.ts:ALERTE_CAUTION_SEUILS`
- **Consommateurs** : alertes, tableau de bord, rapport
- **Invariants** : une seule valeur de chaque seuil — test : `seuils caution uniques`

## Groupes de statuts

| Groupe | Statuts | Fichier propriétaire |
|---|---|---|
| Caution active | ACTIVE | `lib/cautions/regles.ts` |
| Caution non soldée | ACTIVE, EXPIREE | `lib/cautions/regles.ts` |
| Caution soldée | LIBEREE, APPELEE | `lib/cautions/regles.ts` |
| Marché terminé | CLOTURE, RESILIE, ANNULE, INFRUCTUEUX | `lib/cautions/regles.ts:MARCHES_TERMINES` |
| Offre en cours | `PHASE_STATUTS['en-cours']` | existant (importé par `a-traiter.ts`) |

Test d'exhaustivité : chaque valeur de `StatutCaution` appartient à « non soldée » ou « soldée », jamais aux deux.

## Décisions tranchées (2026-12-01, Abel)

| # | Question | Décision |
|---|---|---|
| D1 | Règle de l'action proposée | Celle du tableau de bord ; « Prorogation » partout ; échue encore nécessaire = prorogation urgente ; « statut à corriger » réservé aux échues plus nécessaires |
| D2 | Encours | Cautions non soldées (active + expirée), avec « dont échues » ; « cautions actives » garde son nom pour les analyses |
| D3 | « Caution active » à 9 endroits | Une seule définition importée partout |
| D4 | Seuil de 30 jours | La constante existante, unique |
| D5 | Correction de l'action | Pas de correction d'action : on corrige la donnée et on note la démarche lancée (boutons rapides) ; correction forcée seulement si les exceptions se multiplient (avis de contre-expertise) |
| D6 | Démarche en attente | Hors actions à mener, compteur « en attente de la banque », relance à 7 jours |
| T1 | Caution appelée | Hors encours, affichée à part en rouge, section séparée du rapport gestionnaire |
| T2 | Caution sans rattachement | Aucune action, « à rattacher », comptée dans l'encours |

## Décisions en attente

| # | Question | Fichiers concernés | Recommandation |
|---|---|---|---|
| — | Aucune | — | — |
