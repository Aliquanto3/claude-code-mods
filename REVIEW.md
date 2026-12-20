# REVIEW.md

Points vérifiés par le relecteur (humain ou agent) sur chaque diff.

## 1. Invariants non négociables
- `claude plugin validate plugins/diff-replie --strict` et `claude plugin test plugins/diff-replie` passent sur la version épinglée en CI.
- Le mod ne touche qu'à l'affichage : jamais le contenu renvoyé au modèle, jamais une erreur ni un outil hors Edit, Write, Bash, PowerShell.
- Pas d'appel réseau, pas d'écriture de fichier.
- État du mod remis à zéro à chaque `session.start` et `session.end` (`/clear`, `/resume`).
- Tout changement d'état hors du rendu courant appelle `$.ui.invalidate('ui.render')`.
- Comportement par défaut inchangé quand une option nouvelle n'est pas activée.

## 2. Points d'accroche partagés

| Quand on ajoute… | Penser aussi à… |
|---|---|
| une option (`userConfig`) | `plugin.json`, lecture dans `register.tsx`, README, CHANGELOG, test avec et sans l'option |
| un argument de `/details` | aide de la commande, ligne repliée, README, test |
| un libellé | test qui le vérifie, README (exemples de lignes repliées) |
| une version de Claude Code | `validate.yml`, prérequis du README |

## 3. Tests
- Les tests (`register.test.ts`) couvrent les vues `desktop` et plein écran quand le rendu diffère.
- Valeurs attendues écrites en dur (libellés exacts), pas recalculées avec le code testé.
- Pas de mock des fonctions du mod : on les exécute par le harnais de `claude plugin test`.
