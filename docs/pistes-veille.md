# Pistes issues de la veille

Dépôts dont s'inspirer, relevés par la veille sur les agents de code. Ce sont des idées à cadrer, pas des décisions : rien n'a été testé ici. Analyse d'origine : dépôt `veille-agents-code`, `synthese/complement-2026-11-14.md`.

## Vague du 2026-11-14

| Source | Idée à reprendre | Réserve |
|---|---|---|
| [alexeyw/lot-map](https://github.com/alexeyw/lot-map) (MIT, v0.7.0, commit `09f6b93`) | Un mod qui affiche un panneau à côté du chat : chaque appel d'outil allume une « station » (fichiers, shell, réseau, agents, hooks). À lire pour deux choses : la classification des appels d'outils par famille (`hooks/classify.ts`) et l'enregistrement du mod par un seul module (`hooks/register.tsx`). Selon son README, il n'écrit rien sur disque et n'ajoute rien au contexte, ce qui est la bonne contrainte pour un mod. | Dépôt créé le 2026-11-09 ; code non lu en entier ; demande 144 colonnes. À lire, pas à installer. |
| [backnotprop/plannotator](https://github.com/backnotprop/plannotator) (Apache-2.0, v0.28.64) | Exemple d'accroche au plan mode : un hook `PermissionRequest` sur `ExitPlanMode` qui ouvre une interface de relecture, plus un mod désactivable par variable d'environnement. | Trois hooks, dont un à l'entrée du plan mode dont le contenu n'a pas été lu ; vérifie la dernière release sur GitHub à chaque ouverture. |

## Vague du 2026-12-20

Analyse : `docs/veille-concurrence-2026-12-20.md`.

## État des pistes (cadrage du 2026-12-21)

| Piste | État | Suite |
|---|---|---|
| 1. Prérequis du README (2.1.287, variable retirée) | Livrée en 1.1.0 | — |
| 2. diff-replie ou `/focus`, renvoi vers `/diff` | Livrée en 1.1.0 | — |
| 3. Visibilité (topic `claude-code-mod`, avant / après, sortie de `validate`) | Livrée en 1.1.0 | — |
| 4. Fin de la sortie shell (`finSortie`) | Livrée en 1.1.0 (`docs/fiches/piste-4-fin-sortie-shell.md`) | — |
| 5. `/details` par type, option `replier` | Livrée en 1.1.0 (`docs/fiches/piste-5-details-par-type.md`) | Vérification reportée : `"replier": 1` écrit à la main dans `settings.json`, puis `claude plugin details diff-replie` (taille S) |
| 6. Interface en anglais | Cadrée : `docs/fiches/piste-6-interface-anglais.md` | Validée le 2026-12-21 (1.2.0, section anglaise dans le README) ; en développement |
| lot-map (2026-11-14) | Close | Ses deux leçons sont déjà en place : un seul module `hooks/register.tsx`, classement par famille d'outil (`kindOf`). Rien à reprendre tant qu'il n'y a qu'un mod |
| plannotator (2026-11-14) | Écartée | Veille du 2026-12-05 : Ctrl+G et les commentaires de diff du bureau restent la voie native ; hors de l'objectif d'allègement de l'affichage |
| `$.session.usage().promptCache` (veille du 2026-12-05) | Hors dépôt | Concerne un mod de suivi des coûts (`couts-session`), pas diff-replie |
