# 08 — Mise en production (gestes d'Abel)

**What to build:** dans l'ordre de l'ADR 0003 : répétition complète sur une copie des vraies données (annulation testée) ; sauvegarde complète de la production ; migration 1 ; simulation du regroupement sur la production et validation du tableau par Abel ; écriture ; fusion sur main (déploiement automatique) ; recomptage des cautions échues encore « actives ».

**Blocked by:** 01, 02, 03, 04, 05, 06, 07

**Status:** ready-for-human

**Verification command:** `npx prisma migrate status` sur la production (migration 1 appliquée), puis requête en lecture : nombre de cautions sans banque = 0.

**File scope:** aucun fichier du dépôt (gestes distants seulement).

**Skills to use:** disciplined-execution (production-steps), base-test

- [ ] Répétition sur copie verte, annulation testée
- [ ] Sauvegarde faite et vérifiée AVANT la migration
- [ ] Feu vert d'Abel demandé juste avant chaque geste
- [ ] Lecture connectée de l'onglet par Abel
