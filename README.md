# claude-code-mods

Mods pour [Claude Code](https://claude.com/claude-code) : des extensions de son interface, installables en une ligne.

*Mods for Claude Code: interface extensions you install with one line. The mods' interface text is in French.*

## Mods

| Mod | Ce qu'il fait |
|---|---|
| [`diff-replie`](plugins/diff-replie) | Replie les diffs des éditions de fichiers et la sortie des commandes shell en une ligne, regroupe les appels consécutifs du même type, et `/details` déplie tout |

## Installer

Dans une session Claude Code, à l'invite du terminal :

```
/plugin install diff-replie --marketplace Aliquanto3/claude-code-mods
```

Répondre `y` pour ajouter le marketplace, puis choisir la portée (utilisateur par défaut). Le mod est actif aussitôt, sans redémarrage, si les mods de code sont activés.

**Prérequis** : Claude Code 2.1.287 ou plus récent (les mods de code y sont actifs par défaut). Testé avec Claude Code 2.1.353.

Depuis un shell :

```
claude plugin install diff-replie --marketplace Aliquanto3/claude-code-mods
```

Dans l'application de bureau, où `/plugin` ne fonctionne pas : cliquer sur **+** à côté de la zone de saisie, puis **Plugins**, **Add marketplace** avec `Aliquanto3/claude-code-mods`, puis **Add plugin**.

## diff-replie

**Avant** (sans le mod : diffs et sortie de pytest affichés en entier) :

![Avant : sans le mod, les diffs de panier.py et test_panier.py et la sortie complète de pytest remplissent la conversation](docs/img/avant.png)

**Après** (avec le mod, même demande : deux lignes d'édition et une ligne de sortie repliée) :

![Après : avec le mod, « 2 modifications de fichiers » puis « Sortie repliée : 2 lignes de sortie », avec les commandes /details et /diff pour déplier](docs/img/apres.png)

_Captures prises sur Claude Code 2.1.353._

Les éditions de fichiers et les commandes shell occupent beaucoup de place dans la conversation. Le mod les replie :

- **Édition (Edit, Write)** : `⎿  Modifié epics.md (+42 −7)` au lieu du diff ; `Créé notes.md (40 lignes)` pour un nouveau fichier.
- **Commande (Bash, PowerShell)** : la ligne d'appel montre la description de la commande, et la sortie devient `⎿  Sortie repliée : 12 lignes de sortie`.
- **Appels consécutifs du même type**, sans texte entre eux : une seule ligne, par exemple `● 3 commandes shell : Lister le dossier · Compter les lignes · Nettoyer`.
- **Erreurs** : un appel en échec reste affiché en entier.
- **`/details`** : déplie tout, puis replie tout au second appel. `/details edits` ne bascule que les diffs, `/details shell` que les sorties de commandes (la casse et les espaces autour ne comptent pas ; synonymes : `diffs`, `éditions`, `commandes`, `sorties`). Un autre argument ne change rien et affiche l'aide.
- **Plein écran** (`/tui fullscreen`) : les boutons « Voir le diff », « Voir la sortie » et « Voir le détail » déplient un appel ou un groupe d'un clic. En affichage normal, le terminal ne transmet pas les clics : la ligne d'une édition dit `/details ou /diff pour voir`, celle d'une commande `/details pour déplier`.

Le mod ne change que l'affichage : Claude reçoit toujours le résultat complet de chaque appel. Les appels que Claude Code range déjà dans ses propres lignes repliées (lectures, recherches) ne sont pas touchés.

### Options

Quatre options. `langue` choisit la langue des libellés (français par défaut, ou anglais) ; `replier` choisit ce que le mod replie ; `finSortie` et `finSortieLignes`, désactivées par défaut, gardent visibles les dernières lignes de la sortie d'une commande repliée, pour lire le verdict (résultat des tests, total) sans tout déplier.

| Champ | Type | Défaut | Rôle |
|---|---|---|---|
| `replier` | `tout` ou `diffs` | `tout` | `tout` replie les diffs et les sorties de commandes. `diffs` ne replie que les diffs : les commandes shell ne sont ni repliées ni regroupées, leur affichage est celui de Claude Code sans le mod, et `finSortie` n'a alors pas d'effet ; `/details shell` répond `Les sorties de commandes ne sont pas repliées (option replier : diffs).` sans rien changer. Une valeur hors de cette liste compte comme `tout` (vérifié avec le harnais de test de Claude Code, pas par `settings.json`). Avec `diffs`, `/details` seul répond `Diffs dépliés.` / `Diffs repliés.` |
| `finSortie` | booléen | `false` | Affiche sous `⎿  Sortie repliée : …` les dernières lignes non vides de la sortie (de l'erreur si la sortie est vide), en texte atténué, coupées à 160 caractères. Pour un groupe de commandes : la fin de la dernière commande. |
| `finSortieLignes` | nombre, de 1 à 5 | `3` | Nombre de lignes affichées. Un nombre hors bornes est ramené dans ces bornes (0 ou moins donne 1, 9 donne 5, 2.5 donne 2). Une valeur non numérique est refusée par Claude Code : à l'enregistrement par `claude plugin configure`, et au chargement si elle est écrite à la main dans `settings.json` (le mod ne se charge alors pas). |
| `langue` | `fr` ou `en` | `fr` | Langue de tous les libellés du mod : lignes repliées, aide `/details ou /diff pour voir`, titres de groupe, boutons, messages de `/details`. Avec `en`, hors plein écran : `Edited panier.py (+3 −1) · /details or /diff to view`, `Output folded: 12 lines of output · /details to expand`, `3 shell commands`. Le nom `/details` et ses arguments ne changent pas (`edits`, `shell`, et les alias français, acceptés dans les deux langues). Une valeur hors de cette liste compte comme `fr` (vérifié avec le harnais de test de Claude Code, pas par `settings.json`). |

Réglage : dans Claude Code, `/plugin configure diff-replie@claude-code-mods` (commande indiquée par `claude plugin install`). En ligne de commande, `claude plugin configure diff-replie@claude-code-mods` montre les options et celles qui ne sont pas réglées ; `--values-stdin` en enregistre (objet JSON de chaînes sur une ligne, converties selon le type de l'option ; redémarrer Claude Code pour l'appliquer) :

```sh
echo '{"finSortie": "true", "finSortieLignes": "3"}' | claude plugin configure diff-replie@claude-code-mods --values-stdin
```

Ou directement dans `pluginConfigs` de `settings.json`, avec des valeurs typées (booléen, nombre) :

```json
{ "pluginConfigs": { "diff-replie@claude-code-mods": { "options": { "finSortie": true, "finSortieLignes": 3 } } } }
```

### In English

diff-replie folds Edit and Write diffs and shell command output into one line, groups consecutive calls of the same kind, and lets you expand everything with `/details` (`/details edits` or `/details shell` for one kind only). It only changes the display: Claude still receives the full result of every call. Labels are in French by default; set the `langue` option to `en` for English labels:

```json
{ "pluginConfigs": { "diff-replie@claude-code-mods": { "options": { "langue": "en" } } } }
```

Install it as described in the "Installer" section above, then run `/plugin configure diff-replie@claude-code-mods`. Outside full-screen mode, folded lines then read `Edited panier.py (+3 −1) · /details or /diff to view`; in full-screen mode, desktop and IDE, a `View the diff` button replaces the hint. The `/details` command and its arguments are the same in both languages.

### diff-replie ou `/focus` ?

`/focus` (natif) n'affiche que la dernière demande, une ligne de résumé des appels d'outils et la réponse finale. Dans le terminal, il exige le plein écran et cache les messages intermédiaires de Claude. diff-replie apporte autre chose :

- les messages de Claude restent visibles ;
- l'affichage normal est gardé, sans plein écran ;
- les appels consécutifs du même type sont regroupés sur une ligne.

Pour relire un diff replié, `/diff` vient du mod `diff` d'Anthropic ([source](https://github.com/anthropics/claude-code/tree/main/mods)) : volet à côté de la conversation en plein écran, boîte de dialogue en affichage normal. Les deux se complètent.

### Ce que le mod touche

Voici les points d'accroche de Claude Code qu'il utilise (`hooks:`) et les fonctions de Claude Code qu'il appelle (`calls:`), d'après un extrait de la sortie de `claude plugin validate plugins/diff-replie` :

```
hooks: session.start, session.end, command.run{command=details}, turn.start, turn.step, tool.call, ui.render{component=ToolGroup}, ui.render{component=ToolUse}, ui.render{component=ToolResult}
calls: $.clock.after, $.command.register, $.ui.invalidate, $.ui.resolve
spelled at $.command.register: details
```

La sortie complète note aussi deux points d'accroche bloquants sans `.catch` (`command.run{command=details}` et `tool.call`) et des types qui ne déclarent rien sur `$` ; ce sont des remarques, la validation passe (`✔ Validation passed`, y compris avec `--strict` en CI).

Le mod n'écrit aucun fichier et ne fait aucun appel réseau : il ne change que l'affichage.

## Licence

[Apache 2.0](LICENSE).

## Développer un mod

```
claude plugin validate plugins/<mod>
claude plugin test plugins/<mod>
claude --plugin-dir plugins/<mod>
```
