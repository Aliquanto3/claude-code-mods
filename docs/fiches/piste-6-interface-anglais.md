# Piste 6 — Interface en anglais (option)

Source : docs/veille-concurrence-2026-12-20.md, piste 6 (lemo-mod en anglais et chinois, YeonwooSung en anglais et coréen). Taille M.
Statut : cadrée et validée le 2026-12-21.

## Besoin
Les libellés du mod sont en français. Le dépôt est exposé dans le portfolio (`ai-portfolio`, `status-deployed`) :
un utilisateur anglophone doit pouvoir lire les lignes repliées, les boutons et les messages de `/details`.
Le français reste la langue par défaut.

## Choix techniques (appliqués, à consigner)
- Option `userConfig` `langue` : chaîne à choix, `"options": ["fr", "en"]`, défaut `"fr"`, titre « Langue des libellés / Labels language ».
  Une valeur inconnue vaut `fr` (même règle que `replier`, aucune contrainte que le moteur pourrait refuser au chargement).
- Pas de détection automatique : l'API des mods n'expose pas de langue dans nos types (`types/index.d.ts`). Si `claude plugin validate`
  ou la doc des mods en montre une (réglage `language` de Claude Code), la fiche est revue avant le code, pas pendant.
- Un seul dictionnaire `LIBELLES = { fr: {...}, en: {...} }` dans `register.tsx`, choisi à `register()`. Les pluriels passent
  par une fonction par langue (`1 line` / `2 lines`, `1 ligne` / `2 lignes`). Pas de bibliothèque.
- Ne changent pas : le nom de la commande `/details`, ses arguments (`edits`, `shell` et les alias français restent acceptés dans
  les deux langues), les clés et valeurs des options (`replier: tout | diffs`, `finSortie`, `finSortieLignes`).
- Restent en français : les titres et descriptions de `plugin.json` (le manifeste n'a pas de traduction) ; on y ajoute l'anglais
  entre parenthèses ou après une barre oblique, en restant court.

## Libellés à traduire (inventaire du 2026-12-21, `register.tsx`, ~25 chaînes)
Ligne d'aide (`/details ou /diff pour voir`, `/details pour déplier`), résumés (`Créé …`, `Modifié …`, `Sortie repliée : …`,
`aucune sortie`, `N lignes de sortie`), titres de groupe (`N commandes shell`, `N modifications de fichiers`, `dont N en échec`),
boutons (`Voir …`, `Masquer …`, `Replier les …`), description et réponses de `/details` (6 messages), valeurs de repli
(`commande`, `fichier`).

## Critères d'acceptation
- Given le mod sans option, When n'importe quel scénario des tests existants, Then libellés identiques à 1.1.0 (tests existants inchangés).
- Given `langue: "en"`, When une édition est repliée hors plein écran, Then la ligne dit `Edited panier.py (+3 −1) · /details or /diff to view`.
- Given `langue: "en"`, When une commande shell de 12 lignes est repliée, Then `Output folded: 12 lines of output · /details to expand`.
- Given `langue: "en"` et trois commandes consécutives, Then le groupe s'intitule `3 shell commands` et le bouton plein écran `Fold the 3 shell commands`.
- Given `langue: "en"`, When `/details`, `/details edits`, `/details foo`, Then les six messages sont en anglais ; `/details éditions` est toujours reconnu.
- Given `langue: "en"` et `1` ligne de sortie, Then `1 line of output` (singulier).
- Given `langue: "de"` via `test(..., { options })`, Then le mod se charge et affiche en français.
- Les libellés anglais exacts sont écrits en dur dans les tests (règle de `REVIEW.md`).

## Fichiers
`plugins/diff-replie/.claude-plugin/plugin.json`, `hooks/register.tsx`, `hooks/register.test.ts`,
`README.md` (section Options), `CHANGELOG.md` (Non publié). Selon l'arbitrage 2 ci-dessous : `README.en.md`.

## Arbitrages (Anaël, 2026-12-21)
1. Faite maintenant, version 1.2.0 (la publication de la release reste une étape à part).
2. README : courte section anglaise (« In English ») dans le README actuel, pas de `README.en.md`.

## Aiguillage
Un fichier source, contrat d'options étendu sans en changer un existant : `dev-story` (Sonnet) → `second-avis` → `reviewer`.
