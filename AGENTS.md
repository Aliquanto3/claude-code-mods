# claude-code-mods

Mods pour l'interface de Claude Code. Un seul mod : `plugins/diff-replie` (TypeScript, `hooks/register.tsx`).

## Commandes
- Contrôle rapide (avant chaque rapport) : `uv run --no-project python .claude/cost-kit/controle_rapide.py`
- Validation : `claude plugin validate plugins/diff-replie --strict`
- Tests : `claude plugin test plugins/diff-replie`
- CI : `.github/workflows/validate.yml` (version de Claude Code épinglée).

## Règles
- Textes, libellés et docs en français.
- Toute évolution visible : entrée dans `plugins/diff-replie/CHANGELOG.md` et README à jour.
- Version SemVer dans `plugins/diff-replie/.claude-plugin/plugin.json`.
