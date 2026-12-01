# PRD — Cautions éditables dans les opportunités à partir de « Dossier en préparation »

## Problème

Une caution n'arrive pas qu'une fois le marché obtenu. Elle est reçue à plusieurs étapes de la mise en concurrence. La caution de soumission et la caution de capacité financière arrivent pendant la préparation du dossier, avant la soumission. La garantie de bonne exécution, la caution de demande d'avance de démarrage et la caution de retenue de garantie arrivent après l'obtention du marché ou son attribution définitive.

Le module « Cautions & Garanties » actuel ne sert bien que le second cas. Depuis un marché, on ajoute une caution déjà rattachée à ce marché. Depuis le module, la caution est créée sans aucun lien. Il n'existe aucun moyen de la rattacher ensuite, et aucun lien avec les opportunités. Les deux cautions qui conditionnent le dépôt de l'offre n'ont donc nulle part où vivre au moment où elles sont reçues. Le risque est de déposer sans caution valide, ou avec une caution qui expire avant la fin de l'évaluation des offres.

## Solution

L'utilisateur peut gérer les cautions de soumission et de capacité financière directement depuis l'opportunité, dès que le dossier est en préparation.

- Il **crée** une caution depuis l'opportunité, déjà rattachée à elle, ou il **rattache** une caution déjà créée dans le module et encore sans lien.
- La page du marché offre le même double geste, **créer** ou **rattacher**. Pour un marché issu d'une opportunité, elle propose les cautions de bonne exécution, d'avance de démarrage et de retenue de garantie. Pour un marché sans opportunité d'origine, elle propose les cinq types, puisqu'aucune opportunité ne peut porter les deux cautions d'avant le dépôt.
- Quand une opportunité débouche sur un marché, ses cautions apparaissent automatiquement sur la page du marché, sans ressaisie. Elles restent rattachées à l'opportunité d'origine pour garder l'historique.
- Les alertes d'échéance existantes couvrent aussi ces cautions.

## Utilisateur cible

Les personnes de STAM qui montent les dossiers d'offre et suivent les cautions. Elles reçoivent la caution de la banque avant le dépôt et doivent s'assurer qu'elle est valide jusqu'à l'évaluation des offres. Les rôles ADMIN et AVANCE créent, modifient et rattachent. Les autres rôles consultent seulement, comme pour l'opportunité elle-même.

## User Stories

1. US-1 : En tant qu'ADMIN ou AVANCE, je veux voir les cautions d'une opportunité depuis sa page, afin de savoir d'un coup d'œil où en sont les garanties du dossier.
2. US-2 : En tant qu'ADMIN ou AVANCE, je veux créer une caution de soumission depuis une opportunité dont le dossier est en préparation, afin de l'enregistrer dès que la banque me la remet.
3. US-3 : En tant qu'ADMIN ou AVANCE, je veux créer une caution de capacité financière depuis une opportunité, avec le même formulaire, afin de suivre cette garantie avant la soumission.
4. US-4 : En tant qu'ADMIN ou AVANCE, je veux rattacher à une opportunité une caution déjà créée dans le module et encore sans lien, afin de ne pas la ressaisir.
5. US-5 : En tant qu'ADMIN ou AVANCE, je veux retrouver les cautions d'une opportunité sur la page du marché issu de cette opportunité, afin de suivre la caution de soumission jusqu'à sa libération.
6. US-6 : En tant qu'ADMIN ou AVANCE, je veux créer ou rattacher depuis la page d'un marché une caution de bonne exécution, d'avance de démarrage ou de retenue de garantie (et, pour un marché sans opportunité d'origine, de soumission ou de capacité financière), afin de tout gérer au même endroit.
7. US-7 : En tant qu'ADMIN ou AVANCE, je veux modifier ou changer le statut d'une caution depuis l'opportunité ou le marché, afin de la tenir à jour (active, expirée, libérée, appelée).
8. US-8 : En tant qu'ADMIN ou AVANCE, je veux détacher une caution rattachée par erreur, afin de la rattacher ailleurs sans la supprimer.
9. US-9 : En tant qu'EXPLOITATION ou VISITEUR, je veux consulter les cautions d'une opportunité sans pouvoir les modifier, afin de garder la même règle que pour l'opportunité.
10. US-10 : En tant qu'ADMIN ou AVANCE, je veux être alerté par e-mail avant l'échéance d'une caution rattachée à une opportunité, afin de ne pas déposer ou attendre une attribution avec une garantie périmée.
11. US-11 : En tant qu'ADMIN ou AVANCE, je veux voir un message clair quand une opportunité n'a encore aucune caution, avec les deux gestes proposés (créer ou rattacher), afin de savoir quoi faire.
12. US-12 : En tant qu'ADMIN ou AVANCE, je veux que la liste de rattachement ne me propose que des cautions sans lien et d'un type compatible, afin de ne pas rattacher la mauvaise.

## Critères de succès

- Une caution de soumission créée depuis une opportunité en dossier en préparation apparaît dans la liste de cette opportunité et dans le module « Cautions & Garanties » dès l'enregistrement.
- Une caution sans lien, rattachée à une opportunité, disparaît de la liste des cautions sans lien et apparaît sur l'opportunité.
- Après la création d'un marché issu d'une opportunité, ses cautions apparaissent sur la page du marché sans aucune saisie.
- Un utilisateur sans droit d'écriture ne voit aucun bouton de création, de modification ou de rattachement.
- Une caution rattachée à une opportunité dont l'échéance approche déclenche l'alerte selon les règles existantes, au même seuil que les autres cautions.
- Depuis la page d'un marché issu d'une opportunité, les trois types d'après attribution se créent ou se rattachent, et les deux types de soumission ne sont pas proposés. Un message renvoie vers l'opportunité d'origine pour ceux-là.
- Depuis la page d'un marché sans opportunité d'origine, les cinq types se créent ou se rattachent.
- Les cautions déjà saisies sur des marchés, quel que soit leur type, restent visibles et modifiables avec leur type d'origine.
- Le jour de la mise en ligne, aucun e-mail d'alerte supplémentaire n'est envoyé pour des cautions déjà échues ou déjà alertées avant la mise en ligne.

## Hors périmètre

- La pièce « Caution de soumission » du dossier d'offre ne se met pas à jour automatiquement, et la progression du dossier ne change pas. Elle reste manuelle, la caution est visible à côté.
- Aucune nouvelle règle d'alerte, ni nouveau destinataire.
- Pas de création des cautions de bonne exécution, d'avance de démarrage ou de retenue de garantie depuis une opportunité.
- Pas de rattachement d'une même caution à plusieurs opportunités.
- Pas de nouveau type de caution, pas de modification des statuts existants.
- Pas de dépôt ni de gestion du document scanné de la caution dans cette version.
- Pas de reprise ou de correction automatique des cautions existantes.

## Décisions d'implémentation

- Depuis une opportunité, seuls la caution de soumission et la caution de capacité financière sont proposées.
- La section « Cautions » de l'opportunité est visible dès le statut « Dossier en préparation » et pour tous les statuts suivants. Aucune saisie n'est proposée avant ce statut.
- Depuis la page d'un marché issu d'une opportunité, seuls les trois types d'après attribution sont proposés. Les types de soumission n'y sont pas affichés en grisé : un court message indique qu'ils se gèrent depuis l'opportunité d'origine, avec un lien vers elle.
- Depuis la page d'un marché sans opportunité d'origine (marchés saisis directement ou historiques), les cinq types sont proposés, car il n'existe aucune opportunité pour porter les deux cautions d'avant le dépôt.
- Les cautions déjà saisies sur des marchés restent visibles et modifiables avec leur type d'origine, même si ce type n'est plus proposé à la création.
- Le double geste se présente par deux boutons : « Créer » et « Rattacher ». Le formulaire de création est le même que dans le module, avec le rattachement déjà fait et non modifiable à ce moment-là.
- Le rattachement propose uniquement des cautions sans lien. Une caution est rattachée à une seule opportunité ou à un seul marché.
- Les cautions d'une opportunité s'affichent sur la page du marché qui en est issu, marquées comme venant de l'opportunité. Elles se modifient depuis la caution elle-même, pas depuis deux endroits qui divergeraient.
- Détacher une caution la remet sans lien. Elle n'est pas supprimée.
- Le montant, la banque, les dates et les statuts sont ceux du module actuel.
- Une caution de soumission rattachée à une opportunité peut passer au statut « Libérée », pour la suivre jusqu'à sa libération. L'interdiction actuelle de libérer une caution de soumission reste en vigueur pour les cautions de marché.
- Un état vide explicite s'affiche quand il n'y a aucune caution.
- Les droits suivent ceux de l'opportunité : ADMIN et AVANCE écrivent, les autres consultent.

## Notes complémentaires

- Les 8 cautions existantes n'ont peut-être pas de marché. Elles pourront être rattachées après coup. Je n'ai pas vérifié l'état réel des données de production.
- La fonctionnalité change la structure des données de production, qui sont réelles et ne se reconstituent pas. Une sauvegarde sera nécessaire avant la mise en ligne.
- À vérifier avant la mise en ligne : que les règles d'alerte existantes ne partent pas en rafale le premier jour sur des cautions déjà échues. Les e-mails partent vers de vrais destinataires et ne se rappellent pas.
- Il faudra confirmer que la page du marché propose aujourd'hui toutes les cautions rattachées, y compris celles des types de soumission.
- Hypothèse : une caution de soumission peut rester utile après l'attribution (suivi jusqu'à libération), d'où son affichage sur le marché.

---

# PRD — Rapport bancaire : les cautions par banque

## Problème

Pour préparer un passage ou un courrier à une banque (mainlevée, prorogation), la personne qui suit les cautions n'a aucune vue par banque. Elle ouvre les cautions une à une pour retrouver le marché ou le dossier lié, l'autorité contractante et la pièce à présenter, puis déduit elle-même l'action à demander. L'export actuel liste les cautions sans dire quoi demander ni pour quel marché. Les oublis coûtent cher : une caution qui expire avant la fin de l'évaluation, ou une caution qui pouvait être levée et immobilise encore la ligne bancaire. Le gestionnaire de compte de la banque demande parfois lui-même un état de ce type, qu'il faut reconstituer à la main.

## Solution

Sur la page « Cautions », un onglet « Par banque » s'ajoute à l'onglet « Liste » existant (qui reste l'onglet par défaut). Il montre chaque banque de STAM avec son encours et les actions à mener. En ouvrant une banque, l'utilisateur voit toutes ses cautions — capacité financière comprise — avec, pour chacune, le marché ou le dossier lié, l'autorité contractante, l'action que l'outil propose et la pièce à présenter. L'action proposée est la même que dans « À traiter » du tableau de bord. Quand elle est fausse, l'utilisateur corrige la donnée qui l'a trompée (statut, échéance, rattachement) ; quand la démarche est déjà lancée, il la note avec sa date (« Prorogation demandée le 28/11 ») et la caution passe en « en attente de la banque » jusqu'à la réponse. Il exporte ensuite soit un tableau de travail interne, soit un rapport propre à remettre au gestionnaire de compte, limité à cette banque et sans aucune information interne.

Actions proposées par l'outil :

| Situation | Action proposée | Pièce à présenter |
|---|---|---|
| Caution de soumission ou de capacité financière, offres ouvertes et offre non retenue, ou marché signé et garantie de bonne exécution remise | Mainlevée | PV d'ouverture |
| Garantie de bonne exécution, caution d'avance de démarrage ou caution de retenue de garantie, réception définitive faite | Mainlevée | PV de réception définitive |
| Marché « exécuté, en attente des garanties », garanties non libérées | Mainlevée | selon le type |
| Échéance dans moins de 30 jours, offre ou marché encore en cours | Prorogation | — |
| Échéance passée, offre ou marché encore en cours | Prorogation urgente, en tête de liste | — |
| Échéance passée, caution plus nécessaire mais encore « active » | Mainlevée — « statut à corriger » | selon le type |
| Caution sans opportunité ni marché | Aucune — « à rattacher » | — |
| Caution appelée | Suivi de l'appel, signalé en rouge | — |
| Démarche notée, sans réponse | « En attente de la banque » ; redevient une action à 7 jours de l'échéance | — |
| Autres cas | Aucune | — |

Toutes les démarches se font auprès de la banque. Les noms de banque deviennent une liste fermée ; la fiche de chaque banque (gestionnaire de compte, contact) se modifie depuis sa carte, par l'ADMIN.

## Utilisateur cible

La personne de STAM qui suit les cautions, en rôle ADMIN ou AVANCE (Abel en premier). Elle prépare un passage ou un courrier pour une banque précise : elle ouvre cette banque, vérifie les actions proposées, les corrige au besoin, puis part avec la liste ou remet le rapport au gestionnaire de compte quand il le demande. L'outil est interne ; les rôles EXPLOITATION et VISITEUR n'y ont pas accès.

## User Stories

1. US-1 : En tant qu'ADMIN ou AVANCE, je veux voir dans l'onglet « Par banque » de la page Cautions toutes les banques avec leur encours, leur nombre de cautions actives et leur nombre d'actions proposées, afin de savoir chez quelle banque aller en priorité.
2. US-2 : En tant qu'ADMIN ou AVANCE, je veux ouvrir une banque et voir toutes ses cautions avec le marché ou dossier lié et l'autorité contractante, afin de ne plus ouvrir les cautions une à une.
3. US-3 : En tant qu'ADMIN ou AVANCE, je veux que l'outil me propose pour chaque caution l'action à demander (mainlevée, prorogation, suivi d'appel ou aucune), afin de ne rien oublier.
4. US-4 : En tant qu'ADMIN ou AVANCE, je veux voir pour chaque mainlevée la pièce à présenter, avec un lien si elle est déjà dans l'ERP ou la mention « pièce manquante », afin de savoir ce qui est prêt à partir.
5. US-5 : En tant qu'ADMIN ou AVANCE, je veux corriger depuis la ligne d'une caution la donnée qui fausse l'action (boutons rapides « Marquer libérée », « Nouvelle échéance »), et noter une démarche lancée avec sa date (« Démarche lancée le… »), afin que le rapport, le tableau de bord et les alertes reflètent la réalité sans que l'action me soit reproposée.
6. US-6 : En tant qu'ADMIN ou AVANCE, je veux voir en tête de liste les cautions appelées, les prorogations urgentes, les cautions « statut à corriger » et « à rattacher », afin de traiter d'abord ce qui est grave ou faux.
7. US-7 : En tant qu'ADMIN ou AVANCE, je veux exporter un tableau de travail interne (toutes les colonnes) pour une banque, afin de préparer mon passage.
8. US-8 : En tant qu'ADMIN ou AVANCE, je veux produire un rapport pour le gestionnaire de compte, en PDF et en Excel, limité à sa banque, sans note interne ni pièce manquante, afin de répondre à sa demande en un clic.
9. US-9 : En tant qu'ADMIN, je veux créer une banque et modifier sa fiche depuis sa carte (nom, gestionnaire de compte, contact), afin que chaque caution soit rattachée à la bonne banque et que le rapport soit adressé au bon interlocuteur.
10. US-10 : En tant qu'ADMIN, je veux, à la mise en service, valider le regroupement des noms de banque déjà saisis (variantes d'une même banque), afin qu'aucune banque n'apparaisse en double.
11. US-11 : En tant qu'ADMIN ou AVANCE, je veux choisir la banque dans la liste quand je saisis une caution, afin de ne plus créer de variantes.
12. US-12 : En tant qu'ADMIN ou AVANCE, je veux pouvoir classer un document en « PV d'ouverture », afin que l'outil le retrouve comme pièce de mainlevée.
13. US-13 : En tant qu'utilisateur EXPLOITATION ou VISITEUR, je ne vois pas l'onglet « Par banque », afin que les encours bancaires restent réservés.
14. US-14 : En tant qu'ADMIN ou AVANCE, je veux un message clair sur une banque sans caution active (« Aucune caution active chez cette banque »), afin de ne pas croire à une erreur.
15. US-15 : En tant qu'ADMIN ou AVANCE, je veux voir sur la carte de chaque banque, à part, le nombre de démarches « en attente de la banque » et le montant des cautions appelées (en rouge), afin de savoir ce qui reste à relancer et ce qui est en jeu.
16. US-16 : En tant qu'ADMIN ou AVANCE, je veux lire « Prorogation » dans « À traiter » du tableau de bord comme dans le rapport, afin qu'une même démarche porte un seul nom.

## Critères de succès

1. Sur la page Cautions, l'onglet « Par banque » montre une carte par banque de la liste, avec l'encours, le nombre de cautions actives et le nombre d'actions proposées ; il s'ouvre par un lien direct, y compris sur une banque précise.
2. En cliquant sur une banque, la liste de ses cautions s'affiche en moins de 3 secondes ; chaque caution montre son marché ou dossier, son autorité contractante, l'action proposée et la pièce à présenter (✓ avec lien, ou « pièce manquante »).
3. Une donnée corrigée depuis la ligne (statut, échéance) change l'action à la fois dans le rapport et dans « À traiter » ; une démarche notée fait passer la caution en « en attente de la banque », et elle redevient une action à 7 jours de l'échéance sans réponse saisie.
4. Le bouton « Rapport gestionnaire » produit un PDF et un Excel qui ne contiennent que les cautions non soldées de cette banque (plus, en section séparée, ses cautions appelées), sans note interne ni colonne « pièce manquante » ; le total du pied de page est égal à l'encours affiché sur la carte.
5. Une même caution porte la même action dans le rapport et dans « À traiter » du tableau de bord.
6. Un utilisateur EXPLOITATION ou VISITEUR ne voit pas l'onglet « Par banque » et ne peut pas l'ouvrir par son lien.
7. Après la mise en service, chaque caution existante est rattachée à une banque de la liste ; aucune ne reste sans banque.

## Hors périmètre

- L'envoi automatique du rapport ou d'un e-mail à la banque : l'utilisateur télécharge et envoie lui-même.
- La rédaction des courriers de demande de mainlevée ou de prorogation.
- Le circuit complet de la réponse de la banque : seule la démarche lancée est notée (type et date) ; la réponse se saisit par les statuts et l'échéance existants.
- La correction forcée de l'action proposée : on corrige la donnée ; à reconsidérer seulement si des exceptions réelles se multiplient à l'usage.
- Les frais et commissions bancaires des cautions.
- Tout accès donné à une banque dans l'ERP.
- La correction automatique des statuts périmés : l'outil les signale, l'utilisateur les corrige.
- Les relevés de compte et tout document bancaire autre que les cautions : STAM n'en gère pas d'autre pour ses dossiers.

## Décisions d'implémentation

- Seuil de prorogation : 30 jours avant l'échéance.
- Rapport gestionnaire : en-tête STAM, banque, nom du gestionnaire, date du rapport ; une ligne par caution active (référence, type, montant, date d'émission, échéance, marché ou dossier — numéro et objet court —, autorité contractante, « Demande » = action validée et pièce jointe annoncée) ; pied de page avec l'encours total et le nombre de mainlevées et de prorogations demandées. Exclus : cautions libérées, statut interne, pièces manquantes, notes.
- Le tableau de travail interne reprend toutes les colonnes, pièces manquantes et statuts à corriger compris.
- Les montants restent invisibles pour les rôles qui ne les voient pas ailleurs, en cohérence avec le tableau de bord.
- Une banque sans caution active affiche « Aucune caution active chez cette banque ».
- Une caution appelée est signalée en rouge en tête de liste, avant les statuts à corriger.
- La page Cautions garde l'onglet « Liste » par défaut ; la gestion des banques n'est pas un onglet, elle se fait depuis la carte de chaque banque.
- Encours d'une banque = cautions non soldées (actives et expirées), avec la mention « dont échues » ; les cautions libérées et appelées en sortent, les appelées s'affichent à part en rouge. Définitions détaillées dans le registre du domaine.
- Ordre de la liste d'une banque : appelées, prorogations urgentes, statuts à corriger, à rattacher, puis par échéance.

## Notes complémentaires

- Risque données : l'audit du 20/11 signale 16 cautions échues encore « actives », chiffre à recompter (le dump du 29/09 comptait 8 cautions au total). L'outil les signale sans les corriger.
- Effet sur l'existant : « À traiter » du tableau de bord change (« Renouveler » devient « Prorogation », une caution sans rattachement n'y est plus « à libérer », les démarches en attente en sortent).
- Avis de contre-expertise suivi (2026-12-01) : corriger la donnée plutôt que l'action ; noter la démarche lancée.
- Dépendance : le regroupement des noms de banque doit être validé par Abel avant la mise en service.
- Hypothèse : la mainlevée se demande directement à la banque sur PV d'ouverture ou PV de réception définitive — usage d'Abel, non vérifié auprès de chaque banque.
- Suite possible : génération des courriers de demande de mainlevée et de prorogation.
