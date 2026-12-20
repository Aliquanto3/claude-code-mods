<!-- Veille concurrentielle du 2026-12-20, faite depuis la recherche par topic GitHub et le web. Synthèse des dix projets : https://claude.ai/artifact/V3WtjaFGqRpjUdtVXCkREA -->

# claude-code-mods

**Objectif initial** : proposer des mods pour l'interface de Claude Code, installables en une ligne. Le seul mod publié, `diff-replie` (v1.0.1), allège la conversation : il replie les diffs d'édition et la sortie des commandes shell en une ligne, regroupe les appels consécutifs du même type et déplie tout avec `/details`, sans rien changer à ce que Claude reçoit. Public : Anaël d'abord, puis les utilisateurs francophones de Claude Code (dépôt exposé dans le portfolio). **Topics étudiés** : `claude-code-mods`, `claude-code-plugin`, `claude-code`, plus les fonctions natives de Claude Code qui recoupent le mod.

Veille du 2026-12-20. « Mod » : extension de Claude Code qui fonctionne à l'intérieur du logiciel et peut redessiner son interface. C'est une fonction officielle, active par défaut depuis Claude Code 2.1.287.

## Concurrents principaux

| Concurrent (lien) | Type / maturité (étoiles, dernière activité) | Features | Fond technique | Interface |
|---|---|---|---|---|
| [Vues natives de Claude Code : `/focus`, `viewMode`, Ctrl+O, modes d'affichage du bureau](https://code.claude.com/docs/en/settings-reference#viewmode) | Fonction native d'Anthropic, maintenue | `/focus` n'affiche que la dernière demande, une ligne de résumé des appels d'outils avec le nombre de lignes changées, et la réponse finale. Par défaut, la conversation réduit déjà chaque appel à un résumé (commande lancée, nombre de lignes de sortie). Ctrl+O ouvre la vue complète. Le bureau propose trois vues : Normal, Thinking, Verbose | Réglage `viewMode` (`default`, `verbose`, `focus`), mémorisé d'une session à l'autre. Dans le terminal, `/focus` exige l'affichage plein écran | Aucune installation, une commande ou un raccourci. En revanche, `/focus` cache aussi les messages intermédiaires de Claude |
| [Mod `/diff` intégré (`cc-plugin-diff`)](https://github.com/anthropics/claude-code/tree/main/mods/diff) | Mod d'Anthropic intégré à Claude Code ; source publique, commit du 2026-12-17 | Volet à côté de la conversation avec les changements non commités, fichier par fichier, mis à jour à chaque édition. Choix de la base de comparaison (session, HEAD, branche). S'ouvre seul à la première édition si la place suffit | Mod de référence : tests avec `claude plugin test`, boutons reliés aux actions clavier, état gardé par dépôt | Volet ancré en plein écran (110 à 144 colonnes), boîte de dialogue sinon. C'est un complément de diff-replie plutôt qu'un concurrent : le diff replié reste consultable ici |
| [hellosverre/claude-skins](https://github.com/hellosverre/claude-skins) | 384 ★, MIT, push 2026-11-22 | 16 thèmes. Lignes d'outils avec icône et durée, `▸` pour déplier un appel, diffs en cartes `+N −M`, sortie shell en carte repliée à 8 + 4 lignes (début et fin), parties `quiet` (lectures et recherches repliées), `clip` et `fold`, mode `/skin calm`. Les erreurs restent toujours entières | Chaque partie s'active ou se coupe seule (`/skin <partie> on/off`), avec un réglage par dossier. Aperçus générés par le code du mod. Ne change que l'affichage | Animation GIF de démonstration, aperçus SVG clair et sombre, `/skin help`, mises à jour signalées par une notification. Dans le terminal, les éditions gardent le diff natif |
| [kunchenguid/firstmate — mode Calm](https://github.com/kunchenguid/firstmate/blob/main/docs/calm.md) | 9 743 ★ (pour tout Firstmate), push 2026-12-17 | `/calm` cache les courts messages intermédiaires (moins de 240 caractères, sans retour à la ligne) et garde la réponse finale, avec une animation pendant le travail | Règle de conservation écrite noir sur blanc ; préférence partagée entre deux outils (Pi et Claude Code) | Intégré à un outil plus large ; sa page sur Claude Code parle encore du drapeau de l'accès anticipé |
| [GarvitNangru/claude-code-mods — Readable Layout](https://github.com/GarvitNangru/claude-code-mods) | 34 ★, MIT, push 2026-12-08 | Encadre les messages de l'utilisateur et de Claude, passe les notes intermédiaires en lignes grises discrètes, tire un trait en fin de tour | Un mod par dossier, installable un par un, plus des thèmes assortis | Captures avant / après dans le README, texte à la première personne qui part du besoin |
| [lemomo-ai/lemo-mod](https://github.com/lemomo-ai/lemo-mod) | 106 ★, MIT, push 2026-10-17 | 21 styles, panneau à quatre pages, bandeau d'usage, mode « brief » (réponses de trois phrases au plus), sons, minuteur | 16 mods dans un lot ; seule l'apparence est active à l'installation, tout le reste est désactivé par défaut | Page « Safety » à la première ouverture : ce que fait chaque fonction et ce qu'elle touche. README anglais et chinois, site de démonstration |
| [hamzafer/claude-code-mods](https://github.com/hamzafer/claude-code-mods) | 567 ★, MIT, push 2026-12-19 | Une trentaine de mods, dont `replay-theater` (rejoue les diffs du dernier tour un par un) et `md-preview` | Paquet npm et intégration continue ; mods tiers intégrés au même installeur | `npx claude-code-mods@latest` : on coche les mods voulus dans une liste. Galerie d'images cliquable |

Canal de diffusion plutôt que concurrent : [karanb192/awesome-claude-code-mods](https://github.com/karanb192/awesome-claude-code-mods) (1 162 ★, scan du 2026-12-17, 9 856 mods). Ce catalogue indique pour chaque mod ce qu'il peut lire, écrire, lancer ou envoyer sur le réseau, et repère les dépôts par le topic `claude-code-mod` au singulier. Dans la recherche faite ici, aucun mod public n'avait pour fonction principale de replier les diffs et les sorties.

## Ce qui distingue déjà le projet

- **Le diff des éditions replié dans le terminal.** claude-skins garde le diff natif dans le terminal, `/focus` exige le plein écran, et le mode Normal du bureau ne touche pas au terminal. diff-replie est le seul des mods étudiés à replier `Modifié epics.md (+42 −7)` dans l'affichage terminal normal.
- **Le regroupement des appels consécutifs** (`● 3 commandes shell : …`), avec la description de chaque commande. Les autres mods groupent au plus les lectures et les recherches.
- **Les messages de Claude restent visibles**, contrairement à `/focus` et à Calm qui les cachent. Les erreurs restent affichées en entier, et ce que Claude reçoit ne change pas.
- **Une seule fonction, sans réglage**, alors que claude-skins et lemo-mod sont de gros lots. Tests (`register.test.ts`), changelog, version SemVer.
- **Une interface en français**, ce qu'aucun mod étudié ne propose.

## Recoupements avec les fonctions natives

- **`/focus` et `viewMode: "focus"`** couvrent une bonne part du besoin : une ligne par appel avec le nombre de lignes changées. Ils cachent en plus le texte intermédiaire et exigent le plein écran dans le terminal. diff-replie reste utile tant qu'on veut lire les explications de Claude et travailler dans l'affichage normal.
- **La sortie shell** est déjà réduite à un résumé dans l'affichage par défaut (réglage `verbose` à `false`). La partie « shell » du mod apporte donc surtout le regroupement et la description de la commande.
- **Le volet `/diff`** permet de relire un diff replié : il complète diff-replie sans le rendre inutile.

## Pistes d'inspiration

Classées par rapport gain / effort.

1. **Corriger le prérequis du README** — source : [documentation officielle des mods](https://code.claude.com/docs/en/plugins/mods/overview) et catalogue karanb192. Depuis Claude Code 2.1.287, les mods sont actifs par défaut et `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS` est ignoré : le README demande encore de l'ajouter et cite des tests sur 2.1.280. Indiquer « Claude Code 2.1.287 ou plus récent », retirer la variable et retester sur la version courante. Gain : lève un frein à l'installation et une information fausse. Effort **S**.
2. **Dire la différence avec `/focus` et renvoyer vers `/diff`** — source : vues natives et mod `/diff` d'Anthropic. Ajouter au README une courte section « diff-replie ou `/focus` ? » : messages de Claude gardés, affichage normal, regroupement. Faire dire à la ligne repliée d'une édition « `/details` ou `/diff` pour voir ». Gain : justifie le mod face à la fonction native et relie deux outils complémentaires. Effort **S**.
3. **Se rendre visible** — source : catalogue karanb192 (topic `claude-code-mod`), GarvitNangru (avant / après), claude-skins (aperçus SVG générés). Ajouter le topic `claude-code-mod` au singulier, une capture avant / après dans le README et la sortie de `claude plugin validate` (lignes `hooks:` et `calls:`), comme le fait la page Safety de lemo-mod. Gain : le mod apparaît dans le catalogue avec ce qu'il touche, et ce qu'il fait se voit au premier coup d'œil. Effort **S**.
4. **Garder la fin de la sortie shell visible** — source : claude-skins (`clip`, sortie repliée à 8 + 4 lignes). Au lieu de « 12 lignes de sortie », montrer les 2 ou 3 dernières lignes (résultat des tests, total) sous la ligne repliée, en option. Gain : on lit le verdict sans tout déplier, ce qui sert l'objectif d'allègement sans perdre l'information utile. Effort **M**.
5. **Déplier par type d'appel** — source : claude-skins (parties activées une à une, réglage par dossier). `/details edits` ou `/details shell` plutôt que tout ou rien, et une option pour ne replier que les diffs. Gain : plus de contrôle sans ajouter de bruit. Effort **M**.
6. **Proposer l'interface en anglais** — source : lemo-mod (anglais et chinois), YeonwooSung (anglais et coréen). Une option du plugin (`userConfig`) pour la langue des libellés. Gain : élargit le public du portfolio. À faire seulement si l'exposition publique compte. Effort **M**.

À ne pas copier : les lots de 16 à 30 mods, les thèmes et les fonctions ludiques. Ils sortent de l'objectif d'un mod sobre, installé en une ligne.

## Sources

- https://code.claude.com/docs/en/plugins/mods/overview
- https://code.claude.com/docs/en/settings-reference#viewmode (et `#verbose`)
- https://code.claude.com/docs/en/fullscreen#search-and-review-the-conversation
- https://code.claude.com/docs/en/desktop#switch-view-modes
- https://github.com/anthropics/claude-code/tree/main/mods (README et `mods/diff/README.md`)
- https://github.com/hellosverre/claude-skins
- https://github.com/kunchenguid/firstmate/blob/main/docs/calm.md
- https://github.com/GarvitNangru/claude-code-mods
- https://github.com/lemomo-ai/lemo-mod
- https://github.com/hamzafer/claude-code-mods
- https://github.com/OneWave-AI/claude-code-mods (lu, écarté : mods ludiques ou de suivi des coûts)
- https://github.com/YeonwooSung/my-claude-code-mods (lu, écarté : outils d'analyse, pas d'allègement de l'affichage)
- https://github.com/karanb192/awesome-claude-code-mods et https://mods.aidojo.si/
- `gh search repos --topic` pour `claude-code-mods`, `claude-code-plugin` et `claude-code` (2026-12-20)
