# Piste 5 — Déplier par type d'appel

Source : docs/veille-concurrence-2026-12-20.md, piste 5. Taille M.

## Besoin
`/details` déplie tout ou replie tout. On veut pouvoir ne déplier que les diffs, ou que les sorties
de commandes, et pouvoir ne replier que les diffs.

## Commande `/details`
L'état `showAll` devient deux booléens, `showEdits` et `showShell`, remis à zéro par session comme aujourd'hui.
Arguments lus sans tenir compte de la casse ni des espaces autour :
- aucun argument : si les deux types sont dépliés, tout replier ; sinon tout déplier. Messages actuels inchangés
  (`Diffs et sorties dépliés.` / `Diffs et sorties repliés.`).
- `edits` (aussi `diffs`, `éditions`, `editions`) : bascule `showEdits` ; `Diffs dépliés.` / `Diffs repliés.`
- `shell` (aussi `commandes`, `sorties`) : bascule `showShell` ; `Sorties de commandes dépliées.` / `Sorties de commandes repliées.`
- autre argument : aucun changement, message `Argument inconnu : <arg>. Utilisez /details, /details edits ou /details shell.`
- Description de la commande : `Déplie ou replie les diffs et les sorties de commandes (/details edits, /details shell)`.
- Un groupe n'est que d'un seul type : il suit le booléen de son type. Les dépliages individuels (boutons) restent comme aujourd'hui.

## Option `replier`
Champ `userConfig` de type chaîne à choix (`"options": ["tout", "diffs"]`, défaut `"tout"`), titre
« Ce que le mod replie ». Avec `diffs`, les commandes shell ne sont ni repliées ni regroupées : leur
affichage est celui de Claude Code sans le mod (l'option `finSortie` n'a alors pas d'effet).
`/details shell` répond alors `Les sorties de commandes ne sont pas repliées (option replier : diffs).` sans rien changer.
Pas de bornes ni de contrainte que le moteur pourrait refuser au chargement (leçon de la piste 4) :
une valeur inconnue lue dans `options` vaut `tout`.

## Critères d'acceptation
- Given le mod sans option, When `/details` est lancé deux fois, Then comportement et messages identiques à aujourd'hui (tests existants inchangés).
- Given une édition et une commande repliées, When `/details edits`, Then le diff est déplié et la commande reste repliée ; message `Diffs dépliés.`
- Given ensuite `/details shell`, Then les deux sont dépliés ; puis `/details` replie tout.
- Given `/details EDITS ` (casse, espaces), Then même effet que `edits`.
- Given `/details foo`, Then rien ne change et le message d'argument inconnu s'affiche.
- Given `replier: "diffs"`, When une commande Bash s'achève, Then elle n'est ni repliée ni regroupée ; une édition reste repliée.
- Given `replier: "n'importe quoi"` via `test(..., { options })` si le moteur l'accepte, Then le mod se charge et replie tout.

## Fichiers
`plugins/diff-replie/.claude-plugin/plugin.json`, `hooks/register.tsx`, `hooks/register.test.ts`,
`README.md` (puce `/details` et section Options), `CHANGELOG.md` (Non publié).
