# Spec — Rapport bancaire : les cautions par banque

Sources : `docs/PRD.md` (section « Rapport bancaire »), `DOMAINE.md` (glossaire et registre, validés le 2026-12-01), `docs/adr/0001` à `0003`. Le vocabulaire est celui du glossaire de `DOMAINE.md`.

## Problème

Pour préparer un passage ou un courrier à une banque (mainlevée, prorogation), la personne qui suit les cautions n'a aucune vue par banque. Elle ouvre les cautions une à une pour retrouver le marché ou l'opportunité, l'autorité contractante et la pièce à présenter, puis déduit seule l'action à demander. Les noms de banque sont saisis librement, avec des variantes. Le PV d'ouverture d'une offre non retenue n'a nulle part où être rangé. Les oublis coûtent cher : caution expirée avant la fin de l'évaluation, ou caution qui aurait pu être levée et immobilise encore la ligne bancaire.

## Solution

La page Cautions gagne un onglet « Par banque » (l'onglet « Liste » reste par défaut). Chaque banque de la liste fermée a une carte : encours (dont échues), cautions actives, actions à mener, démarches en attente, cautions appelées en rouge. En ouvrant une banque, l'utilisateur voit ses cautions avec le marché ou l'opportunité, l'autorité contractante, l'action proposée — la même que dans « À traiter » du tableau de bord — et la pièce de mainlevée (✓ avec lien, ou « pièce manquante »). Il corrige depuis la ligne la donnée qui fausse l'action, ou note la démarche lancée. Il exporte un tableau de travail interne, ou un rapport gestionnaire (PDF et Excel) limité à cette banque. L'ADMIN gère la fiche de chaque banque depuis sa carte, et valide une fois, à la mise en service, le regroupement des noms déjà saisis.

## User stories

1. En tant qu'ADMIN ou AVANCE, je veux un onglet « Par banque » sur la page Cautions, afin de voir mes banques sans quitter la page.
2. En tant qu'ADMIN ou AVANCE, je veux que l'onglet « Liste » reste l'onglet par défaut, afin que mes habitudes ne changent pas.
3. En tant qu'ADMIN ou AVANCE, je veux ouvrir l'onglet et une banque précise par un lien direct, afin de partager ou retrouver la vue.
4. En tant qu'ADMIN ou AVANCE, je veux voir sur chaque carte l'encours de la banque avec la part échue, afin de savoir ce qui est engagé.
5. En tant qu'ADMIN ou AVANCE, je veux voir sur chaque carte le nombre de cautions actives et le nombre d'actions à mener, afin de choisir la banque prioritaire.
6. En tant qu'ADMIN ou AVANCE, je veux voir à part le nombre de démarches « en attente de la banque », afin de savoir ce qui reste à relancer.
7. En tant qu'ADMIN ou AVANCE, je veux voir à part, en rouge, le montant des cautions appelées, afin de ne pas les confondre avec l'encours.
8. En tant qu'ADMIN ou AVANCE, je veux ouvrir une banque et voir toutes ses cautions non libérées, capacité financière comprise, afin de ne plus ouvrir les cautions une à une.
9. En tant qu'ADMIN ou AVANCE, je veux voir pour chaque caution le marché ou l'opportunité lié (numéro, objet court) et l'autorité contractante, afin de préparer ma demande.
10. En tant qu'ADMIN ou AVANCE, je veux voir l'action proposée pour chaque caution (mainlevée, prorogation, prorogation urgente, statut à corriger, à rattacher, suivi de l'appel), afin de savoir quoi demander.
11. En tant qu'ADMIN ou AVANCE, je veux que l'action proposée soit identique à celle de « À traiter » du tableau de bord, afin de n'avoir qu'une vérité.
12. En tant qu'ADMIN ou AVANCE, je veux voir la pièce de mainlevée attendue et si elle est présente (✓ avec lien) ou manquante, afin de partir avec le bon dossier.
13. En tant qu'ADMIN ou AVANCE, je veux que la liste d'une banque soit ordonnée : appelées, prorogations urgentes, statuts à corriger, à rattacher, puis par échéance, afin de traiter l'urgent d'abord.
14. En tant qu'ADMIN ou AVANCE, je veux marquer une caution libérée depuis sa ligne, afin que l'action disparaisse partout.
15. En tant qu'ADMIN ou AVANCE, je veux saisir une nouvelle échéance depuis sa ligne, afin d'enregistrer une prorogation obtenue.
16. En tant qu'ADMIN ou AVANCE, je veux noter une démarche lancée (prorogation ou mainlevée) avec sa date, afin que l'action ne me soit plus reproposée tant que la banque n'a pas répondu.
17. En tant qu'ADMIN ou AVANCE, je veux qu'une démarche en attente redevienne une action à 7 jours de l'échéance sans réponse saisie, afin de relancer à temps.
18. En tant qu'ADMIN ou AVANCE, je veux que la saisie de la réponse (nouvelle échéance ou changement de statut) efface la démarche en attente, afin de ne rien avoir à nettoyer.
19. En tant qu'ADMIN ou AVANCE, je veux que chaque démarche notée reste dans l'historique de la caution, afin de savoir ce qui a été demandé et quand.
20. En tant qu'ADMIN ou AVANCE, je veux exporter un tableau de travail interne d'une banque (toutes les colonnes, pièces manquantes comprises), afin de préparer mon passage.
21. En tant qu'ADMIN ou AVANCE, je veux produire un rapport gestionnaire en PDF et en Excel limité à une banque, afin de répondre à sa demande en un clic.
22. En tant qu'ADMIN ou AVANCE, je veux que ce rapport ne contienne ni note interne, ni statut interne, ni colonne « pièce manquante », afin de pouvoir le remettre tel quel.
23. En tant qu'ADMIN ou AVANCE, je veux que le rapport gestionnaire montre les cautions appelées dans une section séparée, afin que la banque les distingue de l'encours.
24. En tant qu'ADMIN ou AVANCE, je veux que le total du pied du rapport soit égal à l'encours de la carte, afin de pouvoir m'y fier devant la banque.
25. En tant qu'ADMIN ou AVANCE, je veux que l'en-tête du rapport porte STAM, la banque, le nom du gestionnaire et la date, afin qu'il soit adressé.
26. En tant qu'ADMIN, je veux créer une banque et modifier sa fiche (nom, gestionnaire de compte, téléphone, e-mail) depuis sa carte, afin que le rapport aille au bon interlocuteur.
27. En tant qu'ADMIN, je veux archiver une banque qui a des cautions au lieu de la supprimer, afin de ne perdre aucun historique.
28. En tant qu'ADMIN ou AVANCE, je veux choisir la banque dans la liste quand je saisis ou modifie une caution, afin de ne plus créer de variantes.
29. En tant qu'ADMIN, je veux, à la mise en service, voir une proposition de regroupement des noms déjà saisis (et du contact à reprendre) et la valider avant toute écriture, afin qu'aucune banque n'apparaisse en double.
30. En tant qu'ADMIN, je veux qu'après le regroupement chaque caution existante soit rattachée à une banque, afin qu'aucune ne reste sans banque.
31. En tant qu'ADMIN ou AVANCE, je veux classer un document en « PV d'ouverture » ou en « PV de réception définitive », afin que l'outil le retrouve comme pièce de mainlevée.
32. En tant qu'ADMIN ou AVANCE, je veux déposer un document sur une opportunité, afin de ranger le PV d'ouverture d'une offre non retenue.
33. En tant qu'ADMIN ou AVANCE, je veux voir les documents d'une opportunité sur sa fiche et dans la page Documents, afin de les retrouver.
34. En tant qu'ADMIN ou AVANCE, je veux qu'un PV d'ouverture déposé sur l'opportunité vaille pour toutes ses cautions, afin de ne pas le déposer deux fois.
35. En tant qu'ADMIN ou AVANCE, je veux lire « Prorogation » dans « À traiter » comme dans le rapport, afin qu'une démarche porte un seul nom.
36. En tant qu'ADMIN ou AVANCE, je veux qu'une caution sans opportunité ni marché soit signalée « à rattacher » sans action, et comptée dans l'encours, afin de la rattacher sans fausser le total.
37. En tant qu'ADMIN ou AVANCE, je veux qu'une démarche en attente sorte de « À traiter » du tableau de bord, afin que le tableau de bord et le rapport disent la même chose.
38. En tant qu'ADMIN ou AVANCE, je veux un message clair sur une banque sans caution active (« Aucune caution active chez cette banque »), afin de ne pas croire à une erreur.
39. En tant qu'utilisateur EXPLOITATION ou VISITEUR, je ne vois pas l'onglet « Par banque » et ne peux pas l'ouvrir par son lien, afin que les encours restent réservés.
40. En tant qu'AVANCE, je ne peux pas créer, modifier ou archiver une banque, afin que la liste reste maîtrisée par l'ADMIN.

## Décisions d'implémentation

- **Module unique des cautions** (ADR 0003) : un module de fonctions pures, sans accès à la base, porte les groupes de statuts (active, non soldée, soldée), « caution encore nécessaire » (déplacée depuis le tableau de bord), l'action proposée, la pièce de mainlevée attendue, la démarche en attente, l'encours, les cautions appelées et les actions à mener d'une banque. Le tableau de bord (« À traiter », voyants) et le rapport l'importent ; les neuf consommateurs de « caution active » importent la même définition (D3).
- **Action proposée** : règle de `DOMAINE.md` (D1, D5, D6, T1, T2). Seuils : constantes existantes de 30 et 7 jours, uniques (D4). « Renouveler » devient « Prorogation » dans « À traiter ».
- **Schéma, migration 1 (additive)** : table des banques (nom unique, gestionnaire : nom, téléphone, e-mail, facultatifs ; indicateur actif/archivé) ; lien facultatif caution → banque ; sur la caution, type de démarche (prorogation, mainlevée) et date de démarche, facultatifs ; sur le document, rattachement facultatif à une opportunité, avec contrainte en base « opportunité ou marché, jamais les deux » ; deux valeurs ajoutées aux types de document : « PV d'ouverture » et « PV de réception définitive » (définitives, ADR 0003). `banqueNom` et `banqueContact` restent, en lecture, jusqu'à la migration 2.
- **Schéma, migration 2 (retrait)** : lien caution → banque obligatoire, retrait de `banqueNom` et `banqueContact`. Ticket séparé, après validation de l'écran en production.
- **Démarche** : notée par une action serveur dédiée ; effacée par toute action serveur qui change l'échéance ou le statut de la caution ; chaque note et chaque effacement écrivent une ligne d'audit.
- **Pièce de mainlevée présente** : soumission et capacité financière → un document « PV d'ouverture » non supprimé sur l'opportunité ou sur le marché de la caution ; bonne exécution, avance de démarrage, retenue de garantie → un document « PV de réception définitive » non supprimé sur le marché.
- **Regroupement des noms** : une fonction pure propose, à partir des noms saisis, des groupes (normalisation : casse, accents, espaces, ponctuation, sigles) et le contact à reprendre ; un script l'exécute en simulation (aucune écriture, tableau produit hors dépôt), puis en écriture sur accord d'Abel, après la sauvegarde. Le tableau, qui contient de vrais noms, n'est jamais versionné (ADR 0003, dépôt public).
- **Droits** : onglet, lecture et exports réservés à ADMIN et AVANCE, vérifiés dans chaque action serveur et route ; fiche banque (création, modification, archivage) réservée à ADMIN.
- **Interface** : onglets de la page Cautions selon la règle vault « UX — Onglets » ; état de l'onglet et de la banque ouverte dans l'URL ; composants shadcn/ui existants ; pas de nouvelle bibliothèque.
- **Exports** : tableau de travail en Excel (ExcelJS) ; rapport gestionnaire en PDF (@react-pdf/renderer) et Excel, construits à partir des mêmes données calculées que la carte.
- **Effets sur l'existant** : « À traiter » du tableau de bord change (Prorogation, à rattacher, démarches en attente exclues) ; formulaire de caution (sélecteur de banque) ; page Documents et fiche opportunité (documents d'opportunité, deux nouveaux types).

## Décisions de test

- Un bon test vérifie le comportement visible (entrées → action, montants, lignes affichées, contenu exporté), jamais la structure interne.
- **Niveau 1, unitaire, module des cautions** : groupes de statuts (exhaustivité de l'énumération), action proposée pour chaque ligne de la table de règles, démarche en attente et relance à 7 jours, encours et appelées disjoints, pièce présente ou manquante, et les invariants du registre : `caution active, définition unique`, `encours carte = total rapport`, `encours et appelées disjoints`, `action identique tableau de bord / rapport`, `à mener et en attente disjoints`, `actions cartes = lignes caution À traiter`, `seuils caution uniques`, `exhaustivité des groupes de statuts caution`. Précédent : `tableau-de-bord-a-traiter.spec.ts` (lancé par `npm run test:unit`).
- **Niveau 2, unitaire, regroupement des noms** : variantes de casse, d'accents, d'espaces et de sigles regroupées ; noms distincts non fusionnés ; contact repris le premier non vide.
- **Niveau 3, un parcours de bout en bout** sur la base de test locale (skill `base-test`, données `[E2E…]`) : onglet « Par banque », ouverture d'une banque, export du rapport gestionnaire dont le total égale l'encours, refus pour VISITEUR. Précédents : `tests/exports/cautions-exports.spec.ts`, `tests/dashboard/permissions.spec.ts`.
- Les tests existants du tableau de bord sont mis à jour là où « Renouveler » devient « Prorogation ».

## Hors périmètre

- Envoi automatique du rapport ou d'un e-mail à la banque.
- Circuit complet de la réponse de la banque (seule la démarche lancée est notée).
- Correction forcée de l'action proposée (à reconsidérer seulement si les exceptions se multiplient).
- Tout accès donné à une banque dans l'ERP.
- Reclassement en masse des anciens « PV de réception » (au fil de l'eau, signalé par « pièce manquante »).
- Accès des rôles EXPLOITATION et VISITEUR.

## Notes

- Mise en production dans l'ordre de l'ADR 0003 ; sauvegarde de production avant la migration 1, jamais après.
- Recompter avant la mise en service les cautions échues encore « actives » (audit du 20/11 : 16).
- Hypothèse non vérifiée auprès de chaque banque : la mainlevée se demande sur PV d'ouverture ou PV de réception définitive.
