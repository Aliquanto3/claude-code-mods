# Changelog — diff-replie

## Non publié

- `/details edits` et `/details shell` : déplient ou replient seulement les diffs, ou seulement les sorties de commandes (`/details` seul : tout, comme avant). Argument inconnu : message d'aide, rien ne change.
- Option `replier` (`tout` par défaut, ou `diffs`) : avec `diffs`, les commandes shell ne sont ni repliées ni regroupées. Une valeur hors liste vaut `tout`.
- Option `finSortie` (désactivée par défaut) et `finSortieLignes` (1 à 5, défaut 3) : garde visibles les dernières lignes non vides de la sortie shell repliée (dernière commande d'un groupe). Sans réglage, affichage inchangé.
- Doc : captures avant/après et section « Ce que le mod touche » (sortie de `claude plugin validate`) dans le README.
- Prérequis : Claude Code 2.1.287 ou plus récent. Les mods y sont actifs par défaut et
  `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS` est ignorée ; le README ne la mentionne plus.
- CI : `claude plugin validate --strict` et `claude plugin test` tournent sur Claude Code 2.1.353,
  sans la variable d'environnement.
- Types alignés sur Claude Code 2.1.353 : garde de typage dans `detach` (aucun changement de
  comportement) et entrées de test conformes (`origin`, `presentation`, `resume`, résultat d'outil).
- Hors plein écran, la ligne repliée d'une édition (seule ou en groupe) dit « · /details ou /diff pour voir »
  (`/diff` est le mod d'Anthropic, boîte de dialogue hors plein écran) ; les commandes shell gardent « · /details pour déplier ».
- README : section « diff-replie ou `/focus` ? ».
- Icône du mod (`.claude-plugin/icon.png`, 512 x 512).

## 1.0.1

- Correction : le mod ne se chargeait plus sous Claude Code 2.1.280 (`atom`, `read`, `update`,
  retirés de `claude-code`, et l'analyseur interdit de toute façon de passer `$` à une fonction
  importée). L'état du mod (groupes, lignes dépliées, résumés) passe par de simples variables au
  niveau du fichier, remises à zéro à chaque début et fin de session (`/clear`, `/resume`), et les
  changements déclenchés hors du rendu courant (commande `/details`, appel lancé ou terminé, retrait
  d'un appel replié par Claude Code, boutons) appellent désormais `$.ui.invalidate('ui.render')`.
- Retrait du champ `types` du manifeste : le mod n'ajoute rien à `$` dans `engine.create`, ce champ
  ne le concernait pas et produisait un avertissement de validation inutile.
- Comportement inchangé : repli des diffs et des sorties, regroupement des appels consécutifs,
  `/details`.

## 1.0.0

- Version initiale.
