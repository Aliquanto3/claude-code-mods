# Piste 4 — Garder la fin de la sortie shell visible (option)

Source : docs/veille-concurrence-2026-12-20.md, piste 4. Taille M.

## Besoin
Une commande shell repliée affiche `Sortie repliée : N lignes de sortie`. Pour lire le verdict
(résultat des tests, total), il faut tout déplier. En option, on montre sous la ligne repliée les
dernières lignes de la sortie.

## Décisions (validées le 2026-12-20)
- Option **désactivée par défaut** : sans réglage, l'affichage ne change pas.
- Deux champs `userConfig` dans `plugin.json` :
  - `finSortie` (booléen, défaut `false`) : « Afficher les dernières lignes de la sortie shell repliée » ;
  - `finSortieLignes` (nombre, défaut `3`, de 1 à 5) : nombre de lignes affichées.
- Lus par `register(on, options)` (type `PluginOptions`) ; une valeur hors bornes est ramenée dans [1, 5].

## Comportement
- Appel shell seul replié : sous `⎿  Sortie repliée : …`, les N dernières lignes **non vides** de
  `stdout` (si `stdout` est vide : celles de `stderr`), en texte atténué (`dimColor`), indentées
  comme la ligne repliée, chacune coupée à 160 caractères avec `…`.
- Groupe de commandes shell replié : les N dernières lignes de la **dernière** commande du groupe.
- Sortie vide : rien de plus (comportement actuel).
- Appel déplié (`/details`, bouton) : sortie complète, sans doublon.
- Plein écran et affichage normal : même règle ; le bouton « Voir la sortie » reste.
- Éditions (Edit, Write) : jamais concernées.
- Erreurs : non repliées aujourd'hui, inchangé.

## Critères d'acceptation
- Given l'option absente, When une commande shell de 12 lignes est repliée, Then l'affichage est identique à 1.0.1 (tests existants inchangés).
- Given `finSortie: true` et `finSortieLignes: 3`, When la sortie finit par `..`, `` et `2 passed in 0.01s`, Then les lignes affichées sous la ligne repliée sont les 3 dernières non vides, dans l'ordre.
- Given `finSortie: true` et un groupe de deux commandes, When le groupe est replié, Then seules les dernières lignes de la seconde commande sont montrées.
- Given `finSortieLignes: 9`, When l'option est lue, Then 5 lignes au plus.
- Given `finSortie: true` et un appel déplié, Then pas de lignes de fin en plus de la sortie complète.

## Fichiers
`plugins/diff-replie/.claude-plugin/plugin.json`, `hooks/register.tsx`, `hooks/register.test.ts`
(options passées par `test(name, { options }, body)`), `README.md` (section Options, avec la
commande de réglage), `CHANGELOG.md` (Non publié).
