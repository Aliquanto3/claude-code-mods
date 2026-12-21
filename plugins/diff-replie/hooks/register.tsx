import type { Register } from 'claude-code'

import type { Expanded, LeaderOf, Runs, Summaries } from '../types'

// État du mod, en mémoire du process et remis à zéro par `resetState` à chaque début et fin de
// session (/clear, /resume), comme l'affichage replié/déplié lui-même. `claude-code` n'exporte plus
// d'atome réactif : un changement qui doit se voir hors du rendu qui l'a causé (bouton, /details,
// fin d'un appel) passe par `$.ui.invalidate('ui.render')`, qui redessine les rendus du mod.
let expanded: Expanded = []
let runs: Runs = {}
let leaderOf: LeaderOf = {}
let summaries: Summaries = {}
// Déplier d'un coup les diffs ou les sorties de commandes (commande /details) : le seul geste possible
// hors du plein écran, où le terminal ne transmet pas les clics.
let showEdits = false
let showShell = false

function resetState() {
  expanded = []
  runs = {}
  leaderOf = {}
  summaries = {}
  showEdits = false
  showShell = false
}

const COMMAND = 'details'

// Libellés affichés, par langue (option `langue`). Le français est la langue par défaut et celle de toute
// valeur inconnue. Les pluriels passent par une fonction par langue.
const pluralFr = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`
const LIBELLES = {
  fr: {
    hintEdit: ' · /details ou /diff pour voir',
    hintShell: ' · /details pour déplier',
    file: 'fichier',
    command: 'commande',
    lines: (n: number) => pluralFr(n, 'ligne'),
    created: (name: string, lines: string) => `Créé ${name} (${lines})`,
    createdStats: (name: string, lines: string) => `${name} (créé, ${lines})`,
    edited: (stats: string) => `Modifié ${stats}`,
    noOutput: 'aucune sortie',
    outputLines: (lines: string) => `${lines} de sortie`,
    errorLines: (lines: string) => `${lines} d'erreur`,
    interrupted: 'interrompue',
    folded: (parts: string) => `Sortie repliée : ${parts}`,
    shellGroup: (n: number) => `${n} commandes shell`,
    editGroup: (n: number) => `${n} modifications de fichiers`,
    failedCount: (n: number) => ` dont ${n} en échec`,
    running: 'en cours',
    failed: 'échec',
    foldGroup: (title: string) => `Replier les ${title}`,
    viewGroup: 'Voir le détail',
    nounEdit: 'le diff',
    nounShell: 'la sortie',
    hide: (noun: string) => `Masquer ${noun}`,
    view: (noun: string) => `Voir ${noun}`,
    description: 'Déplie ou replie les diffs et les sorties de commandes (/details edits, /details shell)',
    diffsOpen: 'Diffs dépliés.',
    diffsClosed: 'Diffs repliés.',
    allOpen: 'Diffs et sorties dépliés.',
    allClosed: 'Diffs et sorties repliés.',
    shellNotFolded: 'Les sorties de commandes ne sont pas repliées (option replier : diffs).',
    shellOpen: 'Sorties de commandes dépliées.',
    shellClosed: 'Sorties de commandes repliées.',
    unknownArg: (arg: string) => `Argument inconnu : ${arg}. Utilisez /details, /details edits ou /details shell.`,
  },
  en: {
    hintEdit: ' · /details or /diff to view',
    hintShell: ' · /details to expand',
    file: 'file',
    command: 'command',
    lines: (n: number) => pluralFr(n, 'line'),
    created: (name: string, lines: string) => `Created ${name} (${lines})`,
    createdStats: (name: string, lines: string) => `${name} (created, ${lines})`,
    edited: (stats: string) => `Edited ${stats}`,
    noOutput: 'no output',
    outputLines: (lines: string) => `${lines} of output`,
    errorLines: (lines: string) => `${lines} of error`,
    interrupted: 'interrupted',
    folded: (parts: string) => `Output folded: ${parts}`,
    shellGroup: (n: number) => `${n} shell commands`,
    editGroup: (n: number) => `${n} file changes`,
    failedCount: (n: number) => `, ${n} failed`,
    running: 'running',
    failed: 'failed',
    foldGroup: (title: string) => `Fold the ${title}`,
    viewGroup: 'View details',
    nounEdit: 'the diff',
    nounShell: 'the output',
    hide: (noun: string) => `Hide ${noun}`,
    view: (noun: string) => `View ${noun}`,
    description: 'Expands or folds diffs and command outputs (/details edits, /details shell)',
    diffsOpen: 'Diffs expanded.',
    diffsClosed: 'Diffs folded.',
    allOpen: 'Diffs and outputs expanded.',
    allClosed: 'Diffs and outputs folded.',
    shellNotFolded: 'Command outputs are not folded (option replier: diffs).',
    shellOpen: 'Command outputs expanded.',
    shellClosed: 'Command outputs folded.',
    unknownArg: (arg: string) => `Unknown argument: ${arg}. Use /details, /details edits or /details shell.`,
  },
}
type Labels = typeof LIBELLES.fr
const labelsOf = (langue: unknown): Labels => (langue === 'en' ? LIBELLES.en : LIBELLES.fr)
const hintOf = (kind: Kind, l: Labels) => (kind === 'edit' ? l.hintEdit : l.hintShell)
// Une édition peut aussi se relire dans le volet `/diff` (mod d'Anthropic) : on le dit.
// Les boutons ne répondent qu'où la surface transmet les clics : terminal plein écran, desktop, IDE.
const canPress = (e: { surface: string; viewport?: { isFullscreen?: boolean } }) =>
  e.surface !== 'terminal' || e.viewport?.isFullscreen === true

type Kind = 'edit' | 'shell'
const kindOf = (tool: string): Kind | null =>
  tool === 'Edit' || tool === 'Write' ? 'edit' : tool === 'Bash' || tool === 'PowerShell' ? 'shell' : null
const isShown = (kind: Kind) => (kind === 'edit' ? showEdits : showShell)

// Arguments de /details : la casse et les espaces autour ne comptent pas.
const EDIT_ARGS = ['edits', 'diffs', 'éditions', 'editions']
const SHELL_ARGS = ['shell', 'commandes', 'sorties']

type Patch = { lines: string[] }[]
type EditOutput = { filePath?: string; structuredPatch?: Patch; type?: 'create' | 'update'; content?: string; staged?: boolean }
type ShellOutput = { stdout?: string; stderr?: string; interrupted?: boolean }
type ShellInput = { command?: string; description?: string }

const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path
const lineCount = (text = '') => (text.trim() === '' ? 0 : text.trimEnd().split('\n').length)

const isCreate = (tool: string, output: EditOutput) => tool === 'Write' && output.type === 'create'

export const editStats = (tool: string, output: EditOutput, l: Labels = LIBELLES.fr) => {
  const name = baseName(output.filePath ?? l.file)
  if (isCreate(tool, output)) return l.createdStats(name, l.lines(lineCount(output.content)))
  let added = 0
  let removed = 0
  for (const hunk of output.structuredPatch ?? []) {
    for (const line of hunk.lines) {
      if (line.startsWith('+')) added += 1
      else if (line.startsWith('-')) removed += 1
    }
  }
  return `${name} (+${added} −${removed})`
}

export const summarizeEdit = (tool: string, output: EditOutput, l: Labels = LIBELLES.fr) =>
  isCreate(tool, output)
    ? l.created(baseName(output.filePath ?? l.file), l.lines(lineCount(output.content)))
    : l.edited(editStats(tool, output, l))

export const summarizeShell = (output: ShellOutput, l: Labels = LIBELLES.fr) => {
  const out = lineCount(output.stdout)
  const err = lineCount(output.stderr)
  const parts = [out === 0 ? l.noOutput : l.outputLines(l.lines(out))]
  if (err > 0) parts.push(l.errorLines(l.lines(err)))
  if (output.interrupted) parts.push(l.interrupted)
  return l.folded(parts.join(', '))
}

const TAIL_MAX = 5
const TAIL_WIDTH = 160

// Nombre de lignes de fin demandé, ramené dans [1, 5] (défaut 3 si la valeur n'est pas un nombre).
export const clampTail = (value: unknown) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : 3
  return Math.min(TAIL_MAX, Math.max(1, n))
}

// Dernières lignes non vides de la sortie (stdout, sinon stderr), coupées à 160 caractères.
export const tailLines = (output: ShellOutput, count: number) => {
  const nonEmpty = (text = '') => text.split('\n').map(l => l.trimEnd()).filter(l => l.trim() !== '')
  // Coupe par point de code (Array.from) : une paire de substitution (emoji) n'est jamais cassée.
  const cut = (l: string) => {
    const chars = Array.from(l)
    return chars.length > TAIL_WIDTH ? `${chars.slice(0, TAIL_WIDTH - 1).join('')}…` : l
  }
  const lines = nonEmpty(output.stdout)
  const source = lines.length > 0 ? lines : nonEmpty(output.stderr)
  return source.slice(-count).map(cut)
}

export const groupTitle = (kind: Kind, count: number, l: Labels = LIBELLES.fr) => (kind === 'shell' ? l.shellGroup(count) : l.editGroup(count))

const groupOf = (id: string) => {
  const leader = leaderOf[id]
  const ids = leader ? (runs[leader] ?? []) : []
  return { leader, ids, isGrouped: ids.length > 1 }
}

// Retire des groupes du mod les appels que Claude Code a rangés dans ses propres lignes ;
// rend, pour chaque groupe touché, le nouvel appel de tête (null si le groupe est vide).
// Coût borné par la taille des groupes touchés, pas par l'historique de la session.
function detach(gone: string[]): Record<string, string | null> {
  const moved: Record<string, string | null> = {}
  const goneIds = new Set(gone)
  for (const leader of new Set(gone.map(id => leaderOf[id]).filter((l): l is string => l !== undefined))) {
    const members = (runs[leader] ?? []).filter(x => !goneIds.has(x))
    delete runs[leader]
    const newLeader = members[0] ?? null
    moved[leader] = newLeader
    if (newLeader) {
      runs[newLeader] = members
      for (const id of members) leaderOf[id] = newLeader
    }
  }
  for (const id of gone) delete leaderOf[id]
  return moved
}

export const register: Register = (on, options) => {
  // Option : langue des libellés (`fr` par défaut ; toute autre valeur, inconnue comprise, vaut `fr`).
  const l = labelsOf(options?.langue)
  // Option : garder visibles les dernières lignes de la sortie shell repliée (désactivée par défaut).
  const tailCount = options?.finSortie === true ? clampTail(options.finSortieLignes) : 0
  // Option : `diffs` ne replie que les éditions ; toute autre valeur (y compris inconnue) replie tout.
  const foldsShell = options?.replier !== 'diffs'
  // Suivi des appels consécutifs : même type, sans texte du modèle entre eux.
  let current: { leader: string; kind: Kind } | null = null
  let textSinceLastCall = false
  // Appels déjà rangés par Claude Code dans ses propres lignes (voir ui.render ToolGroup).
  const engineFolded = new Set<string>()
  const resetSession = () => {
    resetState()
    current = null
    textSinceLastCall = false
    engineFolded.clear()
  }

  on('session.start', async ($, e, next) => {
    resetSession()
    await $.command.register({ name: COMMAND, description: l.description })
    return next(e)
  })

  on('session.end', ($, e, next) => {
    resetSession()
    return next(e)
  })

  on('command.run', { command: COMMAND }, ($, e) => {
    const arg = (e.args ?? '').normalize('NFC').trim().toLowerCase()
    if (arg === '') {
      const open = !(showEdits && (showShell || !foldsShell))
      showEdits = open
      if (foldsShell) showShell = open
      $.ui.invalidate('ui.render')
      if (!foldsShell) return { text: open ? l.diffsOpen : l.diffsClosed }
      return { text: open ? l.allOpen : l.allClosed }
    }
    if (EDIT_ARGS.includes(arg)) {
      showEdits = !showEdits
      $.ui.invalidate('ui.render')
      return { text: showEdits ? l.diffsOpen : l.diffsClosed }
    }
    if (SHELL_ARGS.includes(arg)) {
      if (!foldsShell) return { text: l.shellNotFolded }
      showShell = !showShell
      $.ui.invalidate('ui.render')
      return { text: showShell ? l.shellOpen : l.shellClosed }
    }
    return { text: l.unknownArg((e.args ?? '').trim()) }
  })

  on('turn.start', ($, e, next) => {
    current = null
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    if (result.answer.trim() !== '') textSinceLastCall = true
    return result
  })

  on('tool.call', async ($, e, next) => {
    const id = e.tool_use_id
    const kind = kindOf(e.tool)
    const isSubagent = 'agentId' in e && Boolean(e.agentId)
    if (!id || isSubagent) return next(e)
    // Option replier: diffs : une commande shell n'est ni suivie ni regroupée, et coupe une série d'éditions.
    if (!kind || (kind === 'shell' && !foldsShell)) {
      current = null
      return next(e)
    }

    if (!current || current.kind !== kind || textSinceLastCall) current = { leader: id, kind }
    textSinceLastCall = false
    const leader = current.leader
    // Les arguments de l'appel sont à plat sur l'événement (e.command, e.file_path).
    const input = e as unknown as ShellInput & { file_path?: string }
    const pending = kind === 'shell' ? (input.description ?? input.command ?? l.command) : baseName(input.file_path ?? l.file)

    leaderOf[id] = leader
    ;(runs[leader] ??= []).push(id)
    summaries[id] = { label: `${pending} (${l.running})`, isError: false }
    // La ligne de tête du groupe affiche ce nouvel appel : la redessiner.
    $.ui.invalidate('ui.render')

    const answer = await next(e)
    const isError = Boolean((answer as { isError?: boolean }).isError)
    const output = (answer as { result?: unknown }).result as EditOutput | undefined
    const label = kind === 'edit' && output && !isError ? editStats(e.tool, output, l) : pending
    const tail = kind === 'shell' && tailCount > 0 && output && !isError ? tailLines(output as ShellOutput, tailCount) : undefined
    summaries[id] = { label: isError ? `${label} (${l.failed})` : label, isError, ...(tail && tail.length > 0 ? { tail } : {}) }
    $.ui.invalidate('ui.render')
    return answer
  })

  // Claude Code range déjà certains appels dans ses propres lignes repliées (lectures, `wc`,
  // éditions du dossier temporaire) : on les retire des groupes du mod, sinon un groupe
  // pourrait dépendre d'une ligne invisible. L'écriture part hors du dessin (refusée pendant).

  on('ui.render', { component: 'ToolGroup' }, ($, e, next) => {
    const fresh = e.props.calls.map(c => c.tool_use_id).filter((id): id is string => Boolean(id) && !engineFolded.has(id!))
    if (fresh.length > 0) {
      fresh.forEach(id => engineFolded.add(id))
      $.clock.after(0, () => {
        const moved = detach(fresh)
        if (current && current.leader in moved) {
          const newLeader = moved[current.leader]
          current = newLeader ? { ...current, leader: newLeader } : null
        }
        $.ui.invalidate('ui.render')
      })
    }
    return next(e)
  })

  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const kind = kindOf(e.props.tool)
    if (!kind || (kind === 'shell' && !foldsShell) || isShown(kind)) return next(e)
    const id = e.props.tool_use_id
    const { leader, ids, isGrouped } = groupOf(id)
    const { Box, Button, Text } = $.ui.resolve(e)

    if (isGrouped && leader) {
      const isOpen = expanded.includes(leader)
      if (id !== leader) return isOpen ? next(e) : <Box />
      const toggle = () => {
        expanded = isOpen ? expanded.filter(x => x !== leader) : [...expanded, leader]
        $.ui.invalidate('ui.render')
      }
      if (isOpen) {
        const engineTree = await next(e)
        return (
          <Box flexDirection="column">
            <Button key="replier-groupe" label={l.foldGroup(groupTitle(kind, ids.length, l))} onPress={toggle} />
            {engineTree ?? null}
          </Box>
        )
      }
      const labels = ids.map(x => summaries[x]?.label ?? '…')
      const errors = ids.filter(x => summaries[x]?.isError).length
      const tail = kind === 'shell' && tailCount > 0 ? (summaries[ids[ids.length - 1] ?? '']?.tail ?? []) : []
      const line = (
        <Box marginTop={1}>
          <Text>
            {'● '}
            {groupTitle(kind, ids.length, l)}
            {errors > 0 ? l.failedCount(errors) : ''}
            <Text dimColor> : {labels.join(' · ')}{canPress(e) ? ' ' : hintOf(kind, l)}</Text>
          </Text>
          {canPress(e) ? <Button key="voir-groupe" label={l.viewGroup} onPress={toggle} /> : null}
        </Box>
      )
      if (tail.length === 0) return line
      return (
        <Box flexDirection="column">
          {line}
          {tail.map((row, i) => (
            <Text key={`fin-${i}`} dimColor>
              {'  '}
              {row}
            </Text>
          ))}
        </Box>
      )
    }

    // Appel seul : la description de la commande à la place de son texte.
    const input = e.props.input as ShellInput | undefined
    if (kind !== 'shell' || !input?.description || !input.command || expanded.includes(id)) return next(e)
    return next({ ...e, props: { ...e.props, input: { ...input, command: input.description } } })
  })

  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    const { tool, tool_use_id: id, isErrored } = e.props
    const kind = kindOf(tool)
    const output = e.props.output as (EditOutput & ShellOutput) | undefined
    if (!kind || (kind === 'shell' && !foldsShell) || isErrored || !output || output.staged || isShown(kind)) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    const { leader, isGrouped } = groupOf(id)
    if (isGrouped && leader) return expanded.includes(leader) ? next(e) : <Box />

    const noun = kind === 'edit' ? l.nounEdit : l.nounShell
    if (expanded.includes(id)) {
      const engineTree = await next(e)
      return (
        <Box flexDirection="column">
          {engineTree ?? null}
          <Button
            key="masquer"
            label={l.hide(noun)}
            onPress={() => {
              expanded = expanded.filter(x => x !== id)
              $.ui.invalidate('ui.render')
            }}
          />
        </Box>
      )
    }

    const summary = kind === 'edit' ? summarizeEdit(tool, output, l) : summarizeShell(output, l)
    const tail = kind === 'shell' && tailCount > 0 ? tailLines(output, tailCount) : []
    const line = (
      <Box>
        <Text dimColor>
          {'  ⎿  '}
          {summary}
          {canPress(e) ? ' ' : hintOf(kind, l)}
        </Text>
        {canPress(e) ? (
          <Button
            key="voir"
            label={l.view(noun)}
            onPress={() => {
              expanded = [...expanded, id]
              $.ui.invalidate('ui.render')
            }}
          />
        ) : null}
      </Box>
    )
    if (tail.length === 0) return line
    return (
      <Box flexDirection="column">
        {line}
        {tail.map((row, i) => (
          <Text key={`fin-${i}`} dimColor>
            {'     '}
            {row}
          </Text>
        ))}
      </Box>
    )
  })
}
