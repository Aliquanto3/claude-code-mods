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

## Revue

### Passe 1 (2026-12-20, SHA revu 73dd273, CI absente : contrôle local validate --strict et plugin test sur 2.1.353)
- Important · high · second avis 1 · corrigé : `min`/`max` du userConfig faisaient refuser `finSortieLignes: 9` par le moteur, qui ne chargeait plus le mod. Bornes retirées (`validate --strict` passe sans), `clampTail` garde [1, 5] ; tests par le moteur avec 9 (5 lignes) et 0 (1 ligne), qui échouent avec les anciennes bornes (vérifié).
- Important · medium · second avis 2 · corrigé : README, valeur hors bornes ramenée (0 → 1, 9 → 5, non numérique → 3).
- Nit · info · second avis 3 · corrigé : `claude plugin configure … [--values-stdin]` (vérifié sur 2.1.353) ajouté au README ; « le menu de configuration recharge le mod », non vérifié, retiré. Le chemin `/plugin` n'a pas pu être vérifié (version installée du mod sans options) : à vérifier à la main après publication.
- Nit · low · second avis 4 · corrigé : coupe à 160 par point de code (`Array.from`), test emoji.
- Nit · info · second avis 5 · corrigé : test de sortie CRLF (PowerShell).
- Complexité : 0 constat (`tailLines` linéaire sur la sortie d'un appel, une fois par résultat).

### Passe 2 (2026-12-20, SHA revu 005e072, CI absente : contrôle local validate --strict et plugin test sur 2.1.353)
- Correctifs de la passe 1 vérifiés : tests 9 et 0 passent par `test(..., { options })` et chargent le mod ; -1 (1 ligne) et 2.5 (2 lignes) vérifiés par le moteur (tests temporaires) ; coupe par point de code et CRLF testés ; option absente : rendu inchangé (test existant).
- Important · medium · reviewer · corrigé : le README promettait « non numérique donne 3 ». Faux : le moteur refuse une chaîne dans `settings.json` (« must be a number », mod non chargé) et `claude plugin configure --values-stdin` refuse `"x"` à l'enregistrement (vérifié dans un `CLAUDE_CONFIG_DIR` isolé). README corrigé ; `--values-stdin` convertit `"true"`/`"4"` en booléen/nombre (vérifié). `clampTail(-1)` ajouté au test.
- Nit · info · reviewer · corrigé : chemin « `/plugin`, ouvrir diff-replie… » non vérifié, remplacé par `/plugin configure diff-replie@claude-code-mods`, commande affichée par `claude plugin install` sur 2.1.353 ; « installer le mod propose l'écran de réglage » retiré (non vérifié).
- Complexité : 0 constat.
