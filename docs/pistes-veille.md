# Pistes issues de la veille

Dépôts dont s'inspirer, relevés par la veille sur les agents de code. Ce sont des idées à cadrer, pas des décisions : rien n'a été testé ici. Analyse d'origine : dépôt `veille-agents-code`, `synthese/complement-2026-11-14.md`.

## Vague du 2026-11-14

| Source | Idée à reprendre | Réserve |
|---|---|---|
| [alexeyw/lot-map](https://github.com/alexeyw/lot-map) (MIT, v0.7.0, commit `09f6b93`) | Un mod qui affiche un panneau à côté du chat : chaque appel d'outil allume une « station » (fichiers, shell, réseau, agents, hooks). À lire pour deux choses : la classification des appels d'outils par famille (`hooks/classify.ts`) et l'enregistrement du mod par un seul module (`hooks/register.tsx`). Selon son README, il n'écrit rien sur disque et n'ajoute rien au contexte, ce qui est la bonne contrainte pour un mod. | Dépôt créé le 2026-11-09 ; code non lu en entier ; demande 144 colonnes. À lire, pas à installer. |
| [backnotprop/plannotator](https://github.com/backnotprop/plannotator) (Apache-2.0, v0.28.64) | Exemple d'accroche au plan mode : un hook `PermissionRequest` sur `ExitPlanMode` qui ouvre une interface de relecture, plus un mod désactivable par variable d'environnement. | Trois hooks, dont un à l'entrée du plan mode dont le contenu n'a pas été lu ; vérifie la dernière release sur GitHub à chaque ouverture. |
