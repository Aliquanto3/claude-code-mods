import { expect, mock, test } from 'claude-code/testing'

import { clampTail, summarizeEdit, summarizeShell, tailLines } from './register'

const editOutput = {
  filePath: 'C:/depot/docs/epics.md',
  structuredPatch: [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 3, lines: [' a', '-b', '+c', '+d'] }],
}

test('résume une édition et une commande en une ligne', () => {
  expect(summarizeEdit('Edit', editOutput)).toBe('Modifié epics.md (+2 −1)')
  expect(summarizeEdit('Write', { filePath: '/x/nouveau.md', type: 'create', content: 'l1\nl2\nl3' })).toBe('Créé nouveau.md (3 lignes)')
  expect(summarizeShell({ stdout: 'a\nb\n', stderr: '' })).toBe('Sortie repliée : 2 lignes de sortie')
  expect(summarizeShell({ stdout: '', stderr: 'x', interrupted: true })).toBe("Sortie repliée : aucune sortie, 1 ligne d'erreur, interrompue")
})

// Terminal plein écran : les clics y sont transmis, comme sur desktop.
const viewport = { columns: 120, rows: 40, isFullscreen: true }

test('hors plein écran, une indication remplace le bouton et /details déplie tout', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport: { columns: 120, rows: 40, isFullscreen: false },
    component: 'ToolResult',
    props: { tool_use_id: 'toolu_9', tool: 'Edit', output: editOutput, isErrored: false },
  })
  expect(await ui.find({ key: 'voir' })).toBeUndefined()
  expect(await ui.find({ text: 'Modifié epics.md (+2 −1) · /details ou /diff pour voir' })).toBeDefined()
  expect(await ui.find({ text: '/details pour déplier' })).toBeUndefined()
  await $.command.run({ command: 'details', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } })
  expect(await ui.find({ text: 'diff du moteur' })).toBeDefined()
})

test('hors plein écran, une commande shell garde « /details pour déplier »', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport: { columns: 120, rows: 40, isFullscreen: false },
    component: 'ToolResult',
    props: { tool_use_id: 'toolu_sh', tool: 'Bash', output: { stdout: 'a\nb', stderr: '', interrupted: false }, isErrored: false },
  })
  expect(await ui.find({ text: 'Sortie repliée : 2 lignes de sortie · /details pour déplier' })).toBeDefined()
  expect(await ui.find({ text: '/details ou /diff pour voir' })).toBeUndefined()
})

test('hors plein écran, un groupe d\'éditions dit « /details ou /diff pour voir »', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', () => ({ result: editOutput }))
  for (const id of ['toolu_e1', 'toolu_e2']) await $.tool.call({ tool: 'Edit', tool_use_id: id, file_path: 'C:/depot/docs/epics.md', old_string: 'b', new_string: 'c' })
  const leader = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport: { columns: 120, rows: 40, isFullscreen: false },
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_e1', tool: 'Edit', input: { file_path: 'C:/depot/docs/epics.md' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  expect(await leader.find({ text: '2 modifications de fichiers' })).toBeDefined()
  expect(await leader.find({ text: '/details ou /diff pour voir' })).toBeDefined()
  expect(await leader.find({ text: '/details pour déplier' })).toBeUndefined()
})

test('hors plein écran, un groupe de commandes garde « /details pour déplier »', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  for (const id of ['toolu_g1', 'toolu_g2']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}` })
  const leader = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport: { columns: 120, rows: 40, isFullscreen: false },
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_g1', tool: 'Bash', input: { command: 'echo toolu_g1' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  expect(await leader.find({ text: '2 commandes shell' })).toBeDefined()
  expect(await leader.find({ text: '/details pour déplier' })).toBeDefined()
  expect(await leader.find({ text: '/details ou /diff pour voir' })).toBeUndefined()
})

test('en plein écran, aucun libellé de commande : le bouton remplace l\'indication', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport,
    component: 'ToolResult',
    props: { tool_use_id: 'toolu_fs', tool: 'Edit', output: editOutput, isErrored: false },
  })
  expect(await ui.find({ key: 'voir' })).toBeDefined()
  expect(await ui.find({ text: '/details ou /diff pour voir' })).toBeUndefined()
  expect(await ui.find({ text: '/details pour déplier' })).toBeUndefined()
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`replie puis déplie un diff (${surface})`, async ($, on) => {
    on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
    const ui = await $.ui.mount({
      plugin: 'diff-replie',
      surface,
      viewport,
      component: 'ToolResult',
      requestId: 'toolu_1',
      props: { tool_use_id: 'toolu_1', tool: 'Edit', output: editOutput, isErrored: false },
    })
    expect(await ui.find({ key: 'voir' })).toBeDefined()
    await ui.press({ key: 'voir' })
    expect(await ui.find({ key: 'masquer' })).toBeDefined()
    expect(await ui.find({ text: 'diff du moteur' })).toBeDefined()
    expect(await ui.find({ key: 'voir' })).toBeUndefined()
    await ui.press({ key: 'masquer' })
    expect(await ui.find({ key: 'voir' })).toBeDefined()
  })

  test(`replie la sortie d'une commande (${surface})`, async ($, on) => {
    on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
    const ui = await $.ui.mount({
      plugin: 'diff-replie',
      surface,
      viewport,
      component: 'ToolResult',
      props: { tool_use_id: 'toolu_3', tool: 'Bash', output: { stdout: 'a\nb', stderr: '', interrupted: false }, isErrored: false },
    })
    expect((await ui.find({ key: 'voir' }))?.text).toContain('Voir la sortie')
  })

  test(`laisse les erreurs et les autres outils tels quels (${surface})`, async ($, on) => {
    on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
    const errored = await $.ui.mount({
      plugin: 'diff-replie',
      surface,
      component: 'ToolResult',
      props: { tool_use_id: 'toolu_2', tool: 'Edit', output: editOutput, isErrored: true },
    })
    expect(await errored.find({ key: 'voir' })).toBeUndefined()
  })

  test(`regroupe des commandes consécutives en une ligne (${surface})`, async ($, on) => {
    on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
    on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
    for (const [id, description] of [['toolu_a', 'Lister'], ['toolu_b', 'Compter'], ['toolu_c', 'Nettoyer']]) {
      await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}`, description })
    }
    const mountUse = (id: string) =>
      $.ui.mount({
        plugin: 'diff-replie',
        surface,
        viewport,
        component: 'ToolUse',
        requestId: id,
        props: { tool_use_id: id, tool: 'Bash', input: { command: `echo ${id}` }, isRunning: false, isErrored: false, isInterrupted: false },
      })
    const leader = await mountUse('toolu_a')
    const follower = await mountUse('toolu_b')
    expect((await leader.find({ text: '3 commandes shell' }))).toBeDefined()
    expect((await leader.find({ text: 'Lister · Compter · Nettoyer' }))).toBeDefined()
    expect(await follower.find({ text: 'ligne du moteur' })).toBeUndefined()
    await leader.press({ key: 'voir-groupe' })
    expect(await leader.find({ key: 'replier-groupe' })).toBeDefined()
    expect(await follower.find({ text: 'ligne du moteur' })).toBeDefined()
  })

  test(`un appel replié par Claude Code sort du groupe, le suivant le mène (${surface})`, async ($, on) => {
    const clock = mock.clock(on)
    on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
    on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
    for (const [id, description] of [['toolu_x', 'Compter'], ['toolu_y', 'Lister'], ['toolu_z', 'Dater']]) {
      await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}`, description })
    }
    await $.ui.mount({
      plugin: 'diff-replie',
      surface,
      viewport,
      component: 'ToolGroup',
      props: { calls: [{ tool_use_id: 'toolu_x', tool: 'Bash', input: { command: 'wc' }, isRunning: false, isErrored: false, isInterrupted: false }], isActive: false, isExpanded: false },
    })
    await clock.settle()
    const promoted = await $.ui.mount({
      plugin: 'diff-replie',
      surface,
      viewport,
      component: 'ToolUse',
      requestId: 'toolu_y',
      props: { tool_use_id: 'toolu_y', tool: 'Bash', input: { command: 'echo toolu_y' }, isRunning: false, isErrored: false, isInterrupted: false },
    })
    expect(await promoted.find({ text: '2 commandes shell' })).toBeDefined()
    expect(await promoted.find({ text: 'Lister · Dater' })).toBeDefined()
  })
}

test('une nouvelle session repart repliée et sans groupes (/clear, /resume)', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  on('session.end', ($, e) => ({ sessionId: e.sessionId }))
  for (const id of ['toolu_s1', 'toolu_s2']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}` })
  await $.command.run({ command: 'details', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
  await $.session.end({ reason: 'clear', sessionId: 'ancienne', resume: { id: 'nouvelle' } })
  const result = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'desktop',
    component: 'ToolResult',
    props: { tool_use_id: 'toolu_9', tool: 'Edit', output: editOutput, isErrored: false },
  })
  expect(await result.find({ key: 'voir' })).toBeDefined()
  const use = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'desktop',
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_s1', tool: 'Bash', input: { command: 'echo toolu_s1' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  expect(await use.find({ text: '2 commandes shell' })).toBeUndefined()
  expect(await use.find({ text: 'ligne du moteur' })).toBeDefined()
})

// Option « fin de sortie » : lignes de fin sous la ligne repliée.
const longOutput = { stdout: 'l1\nl2\n..\n\n2 passed in 0.01s\n', stderr: '', interrupted: false }
const mountResult = ($: any, props: Record<string, unknown>) =>
  $.ui.mount({ plugin: 'diff-replie', surface: 'desktop', component: 'ToolResult', props: { isErrored: false, ...props } })

test('par défaut, aucune ligne de fin sous la ligne repliée', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_d', tool: 'Bash', output: longOutput })
  expect(await ui.find({ text: 'Sortie repliée : 5 lignes de sortie' })).toBeDefined()
  expect(await ui.find({ text: '2 passed in 0.01s' })).toBeUndefined()
})

test('finSortie: les 3 dernières lignes non vides, dans l\'ordre', { options: { finSortie: true, finSortieLignes: 3 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_t', tool: 'Bash', output: longOutput })
  expect(await ui.find({ text: 'Sortie repliée : 5 lignes de sortie' })).toBeDefined()
  expect(await ui.find({ text: 'l1' })).toBeUndefined()
  for (const t of ['l2', '..', '2 passed in 0.01s']) expect(await ui.find({ text: t })).toBeDefined()
})

test('finSortie: stderr si stdout est vide, lignes coupées à 160 caractères', { options: { finSortie: true } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_e', tool: 'Bash', output: { stdout: '', stderr: `${'x'.repeat(200)}\nfin`, interrupted: false } })
  expect(await ui.find({ text: 'fin' })).toBeDefined()
  expect(await ui.find({ text: `${'x'.repeat(159)}…` })).toBeDefined()
  expect(await ui.find({ text: 'x'.repeat(160) })).toBeUndefined()
})

test('finSortie: sortie vide, rien de plus', { options: { finSortie: true } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_v', tool: 'Bash', output: { stdout: '\n', stderr: '', interrupted: false } })
  expect(await ui.find({ text: 'Sortie repliée : aucune sortie' })).toBeDefined()
})

const sevenLines = { stdout: 'a1\na2\na3\na4\na5\na6\na7\n', stderr: '', interrupted: false }

test('finSortieLignes: 9 dans les réglages, le mod se charge et montre 5 lignes', { options: { finSortie: true, finSortieLignes: 9 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_b9', tool: 'Bash', output: sevenLines })
  expect(await ui.find({ text: 'Sortie repliée : 7 lignes de sortie' })).toBeDefined()
  for (const t of ['a3', 'a4', 'a5', 'a6', 'a7']) expect(await ui.find({ text: t })).toBeDefined()
  expect(await ui.find({ text: 'a2' })).toBeUndefined()
})

test('finSortieLignes: 0 dans les réglages, ramené à 1 ligne', { options: { finSortie: true, finSortieLignes: 0 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_b0', tool: 'Bash', output: sevenLines })
  expect(await ui.find({ text: 'a7' })).toBeDefined()
  expect(await ui.find({ text: 'a6' })).toBeUndefined()
})

test('finSortieLignes: valeur non entière ou non numérique', () => {
  expect([clampTail(2.7), clampTail(-1), clampTail('x'), clampTail(Number.NaN), clampTail(undefined)]).toEqual([2, 1, 3, 3, 3])
})

test('finSortie: sortie en CRLF (PowerShell sous Windows), sans retour chariot résiduel', { options: { finSortie: true, finSortieLignes: 2 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_crlf', tool: 'PowerShell', output: { stdout: 'un\r\n\r\ndeux\r\ntrois\r\n', stderr: '', interrupted: false } })
  expect(await ui.find({ text: 'deux' })).toBeDefined()
  expect(await ui.find({ text: 'trois' })).toBeDefined()
  expect(await ui.find({ text: 'un' })).toBeUndefined()
  expect(tailLines({ stdout: 'un\r\n\r\ndeux\r\ntrois\r\n' }, 2)).toEqual(['deux', 'trois'])
})

test('finSortie: coupe à 160 caractères sans casser un emoji', () => {
  const [line] = tailLines({ stdout: '😀'.repeat(200) }, 1)
  expect(line).toEqual(`${'😀'.repeat(159)}…`)
  expect(tailLines({ stdout: `${'a'.repeat(158)}😀😀` }, 1)).toEqual([`${'a'.repeat(158)}😀😀`])
})

test('finSortie: appel déplié, sortie complète sans lignes de fin en double', { options: { finSortie: true } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_x1', tool: 'Bash', output: longOutput })
  await ui.press({ key: 'voir' })
  expect(await ui.find({ text: 'sortie du moteur' })).toBeDefined()
  expect(await ui.find({ text: '2 passed in 0.01s' })).toBeUndefined()
})

test('finSortie: un groupe replié montre la fin de la dernière commande seulement', { options: { finSortie: true, finSortieLignes: 2 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  const outputs: Record<string, string> = { toolu_f1: 'premier\nfin-un', toolu_f2: 'deux\nfin-deux' }
  on('tool.call', (_$, e) => ({ result: { stdout: outputs[e.tool_use_id ?? ''], stderr: '', interrupted: false } }))
  for (const id of ['toolu_f1', 'toolu_f2']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}` })
  const leader = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'desktop',
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_f1', tool: 'Bash', input: { command: 'echo toolu_f1' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  expect(await leader.find({ text: '2 commandes shell' })).toBeDefined()
  expect(await leader.find({ text: 'fin-deux' })).toBeDefined()
  expect(await leader.find({ text: 'deux' })).toBeDefined()
  expect(await leader.find({ text: 'fin-un' })).toBeUndefined()
  expect(await leader.find({ text: 'premier' })).toBeUndefined()
})

// /details par type d'appel et option replier.
const runDetails = ($: any, args: string) =>
  $.command.run({ command: 'details', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
const mountDiff = ($: any) => mountResult($, { tool_use_id: 'toolu_pe', tool: 'Edit', output: editOutput })
const mountSortie = ($: any) => mountResult($, { tool_use_id: 'toolu_ps', tool: 'Bash', output: { stdout: 'a\nb', stderr: '', interrupted: false } })

test('/details edits puis /details shell, puis /details replie tout', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  const diff = await mountDiff($)
  const sortie = await mountSortie($)
  expect(await diff.find({ key: 'voir' })).toBeDefined()
  expect(await sortie.find({ key: 'voir' })).toBeDefined()
  expect(await runDetails($, 'edits')).toEqual({ text: 'Diffs dépliés.' })
  expect(await diff.find({ key: 'voir' })).toBeUndefined()
  expect(await diff.find({ text: 'rendu du moteur' })).toBeDefined()
  expect(await sortie.find({ key: 'voir' })).toBeDefined()
  expect(await runDetails($, 'shell')).toEqual({ text: 'Sorties de commandes dépliées.' })
  expect(await sortie.find({ text: 'rendu du moteur' })).toBeDefined()
  expect(await runDetails($, '')).toEqual({ text: 'Diffs et sorties repliés.' })
  expect(await diff.find({ key: 'voir' })).toBeDefined()
  expect(await sortie.find({ key: 'voir' })).toBeDefined()
})

test('/details sans argument avec un seul type déplié : tout déplier', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  const sortie = await mountSortie($)
  await runDetails($, 'shell')
  expect(await runDetails($, '')).toEqual({ text: 'Diffs et sorties dépliés.' })
  expect(await sortie.find({ text: 'rendu du moteur' })).toBeDefined()
})

test('/details : casse, espaces, synonymes et bascule du même type', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  const diff = await mountDiff($)
  expect(await runDetails($, ' EDITS ')).toEqual({ text: 'Diffs dépliés.' })
  expect(await diff.find({ key: 'voir' })).toBeUndefined()
  expect(await runDetails($, 'Éditions')).toEqual({ text: 'Diffs repliés.' })
  expect(await diff.find({ key: 'voir' })).toBeDefined()
  // Forme décomposée (e + accent combinant), telle que certains terminaux la transmettent.
  expect(await runDetails($, 'e\u0301ditions')).toEqual({ text: 'Diffs dépliés.' })
  expect(await runDetails($, 'éditions')).toEqual({ text: 'Diffs repliés.' })
  for (const synonym of ['diffs', 'editions']) await runDetails($, synonym)
  expect(await diff.find({ key: 'voir' })).toBeDefined()
  expect(await runDetails($, 'Commandes')).toEqual({ text: 'Sorties de commandes dépliées.' })
  expect(await runDetails($, 'sorties')).toEqual({ text: 'Sorties de commandes repliées.' })
})

test('/details foo : aucun changement et message d\'argument inconnu', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  const diff = await mountDiff($)
  const sortie = await mountSortie($)
  expect(await runDetails($, ' foo ')).toEqual({ text: 'Argument inconnu : foo. Utilisez /details, /details edits ou /details shell.' })
  expect(await diff.find({ key: 'voir' })).toBeDefined()
  expect(await sortie.find({ key: 'voir' })).toBeDefined()
})

test('/details edits dans un groupe : les éditions suivent leur type, les commandes restent repliées', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  for (const id of ['toolu_k1', 'toolu_k2']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}` })
  const leader = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'desktop',
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_k1', tool: 'Bash', input: { command: 'echo toolu_k1' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  await runDetails($, 'edits')
  expect(await leader.find({ text: '2 commandes shell' })).toBeDefined()
  await runDetails($, 'shell')
  expect(await leader.find({ text: '2 commandes shell' })).toBeUndefined()
  expect(await leader.find({ text: 'ligne du moteur' })).toBeDefined()
})

test('l\'état de /details est remis à zéro par session', async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  on('session.end', ($, e) => ({ sessionId: e.sessionId }))
  await runDetails($, 'edits')
  await $.session.end({ reason: 'clear', sessionId: 'ancienne', resume: { id: 'nouvelle' } })
  expect(await (await mountDiff($)).find({ key: 'voir' })).toBeDefined()
})

test('replier: diffs, une commande Bash n\'est ni repliée ni regroupée, une édition reste repliée', { options: { replier: 'diffs' } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  for (const id of ['toolu_r1', 'toolu_r2']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}` })
  const use = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'desktop',
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_r1', tool: 'Bash', input: { command: 'echo toolu_r1' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  expect(await use.find({ text: '2 commandes shell' })).toBeUndefined()
  expect(await use.find({ text: 'rendu du moteur' })).toBeDefined()
  const sortie = await mountSortie($)
  expect(await sortie.find({ key: 'voir' })).toBeUndefined()
  expect(await sortie.find({ text: 'rendu du moteur' })).toBeDefined()
  expect(await (await mountDiff($)).find({ key: 'voir' })).toBeDefined()
})

test('replier: diffs, /details shell ne change rien et /details bascule les diffs seuls', { options: { replier: 'diffs' } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  const diff = await mountDiff($)
  expect(await runDetails($, 'shell')).toEqual({ text: 'Les sorties de commandes ne sont pas repliées (option replier : diffs).' })
  expect(await runDetails($, '')).toEqual({ text: 'Diffs dépliés.' })
  expect(await diff.find({ key: 'voir' })).toBeUndefined()
  expect(await runDetails($, '')).toEqual({ text: 'Diffs repliés.' })
  expect(await diff.find({ key: 'voir' })).toBeDefined()
})

test('replier: valeur hors liste, le mod se charge et replie tout', { options: { replier: 'xyz' } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  expect(await (await mountSortie($)).find({ key: 'voir' })).toBeDefined()
  expect(await (await mountDiff($)).find({ key: 'voir' })).toBeDefined()
})

// Option langue : libellés anglais écrits en dur.
const en = { options: { langue: 'en' } }
const editOutputEn = { filePath: 'C:/depot/panier.py', structuredPatch: [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 4, lines: ['-a', '+b', '+c', '+d'] }] }
const mountTerminal = ($: any, props: Record<string, unknown>, component = 'ToolResult') =>
  $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport: { columns: 120, rows: 40, isFullscreen: false },
    component,
    props: { isErrored: false, ...props },
  })

test('langue: en, une édition repliée hors plein écran', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await mountTerminal($, { tool_use_id: 'toolu_en1', tool: 'Edit', output: editOutputEn })
  expect(await ui.find({ text: 'Edited panier.py (+3 −1) · /details or /diff to view' })).toBeDefined()
  expect(await ui.find({ text: 'Modifié' })).toBeUndefined()
})

test('langue: en, une création de fichier', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await mountTerminal($, { tool_use_id: 'toolu_en2', tool: 'Write', output: { filePath: '/x/new.md', type: 'create', content: 'l1\nl2\nl3' } })
  expect(await ui.find({ text: 'Created new.md (3 lines) · /details or /diff to view' })).toBeDefined()
})

test('langue: en, une commande de 12 lignes, une seule ligne, erreur et interruption', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const twelve = Array.from({ length: 12 }, (_, i) => `l${i}`).join('\n')
  const ui = await mountTerminal($, { tool_use_id: 'toolu_en3', tool: 'Bash', output: { stdout: twelve, stderr: '', interrupted: false } })
  expect(await ui.find({ text: 'Output folded: 12 lines of output · /details to expand' })).toBeDefined()
  const one = await mountTerminal($, { tool_use_id: 'toolu_en4', tool: 'Bash', output: { stdout: 'a', stderr: '', interrupted: false } })
  expect(await one.find({ text: 'Output folded: 1 line of output · /details to expand' })).toBeDefined()
  const mixed = await mountTerminal($, { tool_use_id: 'toolu_en5', tool: 'Bash', output: { stdout: '', stderr: 'x\ny', interrupted: true } })
  expect(await mixed.find({ text: 'Output folded: no output, 2 lines of error, interrupted · /details to expand' })).toBeDefined()
})

test('langue: en, boutons Voir et Masquer en anglais', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const diff = await mountResult($, { tool_use_id: 'toolu_en6', tool: 'Edit', output: editOutput })
  expect((await diff.find({ key: 'voir' }))?.text).toContain('View the diff')
  await diff.press({ key: 'voir' })
  expect((await diff.find({ key: 'masquer' }))?.text).toContain('Hide the diff')
  const sortie = await mountSortie($)
  expect((await sortie.find({ key: 'voir' }))?.text).toContain('View the output')
})

test('langue: en, trois commandes consécutives : titre du groupe et boutons', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  for (const id of ['toolu_g1', 'toolu_g2', 'toolu_g3']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}` })
  const leader = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'desktop',
    component: 'ToolUse',
    props: { tool_use_id: 'toolu_g1', tool: 'Bash', input: { command: 'echo toolu_g1' }, isRunning: false, isErrored: false, isInterrupted: false },
  })
  expect(await leader.find({ text: '3 shell commands' })).toBeDefined()
  expect((await leader.find({ key: 'voir-groupe' }))?.text).toContain('View details')
  await leader.press({ key: 'voir-groupe' })
  expect((await leader.find({ key: 'replier-groupe' }))?.text).toContain('Fold the 3 shell commands')
})

test('langue: en, un groupe d\'éditions', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', () => ({ result: editOutput }))
  for (const id of ['toolu_e1', 'toolu_e2']) await $.tool.call({ tool: 'Edit', tool_use_id: id, file_path: 'C:/depot/docs/epics.md', old_string: 'b', new_string: 'c' })
  const leader = await mountTerminal($, { tool_use_id: 'toolu_e1', tool: 'Edit', input: { file_path: 'C:/depot/docs/epics.md' } }, 'ToolUse')
  expect(await leader.find({ text: '2 file changes' })).toBeDefined()
  expect(await leader.find({ text: '/details or /diff to view' })).toBeDefined()
})

test('langue: en, /details et ses six messages, arguments français toujours reconnus', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  expect(await runDetails($, 'edits')).toEqual({ text: 'Diffs expanded.' })
  expect(await runDetails($, 'éditions')).toEqual({ text: 'Diffs folded.' })
  expect(await runDetails($, 'shell')).toEqual({ text: 'Command outputs expanded.' })
  expect(await runDetails($, 'commandes')).toEqual({ text: 'Command outputs folded.' })
  expect(await runDetails($, '')).toEqual({ text: 'Diffs and outputs expanded.' })
  expect(await runDetails($, '')).toEqual({ text: 'Diffs and outputs folded.' })
  expect(await runDetails($, ' foo ')).toEqual({ text: 'Unknown argument: foo. Use /details, /details edits or /details shell.' })
})

test('langue: en avec replier: diffs, message de /details shell', { options: { langue: 'en', replier: 'diffs' } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'rendu du moteur' }))
  expect(await runDetails($, 'shell')).toEqual({ text: 'Command outputs are not folded (option replier: diffs).' })
  expect(await runDetails($, '')).toEqual({ text: 'Diffs expanded.' })
  expect(await runDetails($, '')).toEqual({ text: 'Diffs folded.' })
})

test('langue: en, ligne de fin sous la sortie repliée', { options: { langue: 'en', finSortie: true, finSortieLignes: 1 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'sortie du moteur' }))
  const ui = await mountResult($, { tool_use_id: 'toolu_enf', tool: 'Bash', output: { stdout: 'a\nz', stderr: '', interrupted: false } })
  expect(await ui.find({ text: 'Output folded: 2 lines of output' })).toBeDefined()
  expect(await ui.find({ text: 'z' })).toBeDefined()
})

test('langue: valeur hors liste, le mod se charge et affiche en français', { options: { langue: 'de' } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await mountTerminal($, { tool_use_id: 'toolu_de', tool: 'Edit', output: editOutputEn })
  expect(await ui.find({ text: 'Modifié panier.py (+3 −1) · /details ou /diff pour voir' })).toBeDefined()
  expect(await runDetails($, 'edits')).toEqual({ text: 'Diffs dépliés.' })
})

test('langue: en, plein écran : boutons à la place de l\'aide', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await $.ui.mount({
    plugin: 'diff-replie',
    surface: 'terminal',
    viewport,
    component: 'ToolResult',
    props: { tool_use_id: 'toolu_enfs', tool: 'Edit', output: editOutputEn, isErrored: false },
  })
  expect(await ui.find({ text: 'Edited panier.py (+3 −1)' })).toBeDefined()
  expect(await ui.find({ text: '/details or /diff to view' })).toBeUndefined()
  expect((await ui.find({ key: 'voir' }))?.text).toContain('View the diff')
  await ui.press({ key: 'voir' })
  expect((await ui.find({ key: 'masquer' }))?.text).toContain('Hide the diff')
})

test('langue: en, un appel en échec dans un groupe', en, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'ligne du moteur' }))
  on('tool.call', (_$, e) => (e.tool_use_id === 'toolu_f2' ? { isError: true, result: 'boom' } : { result: { stdout: 'ok', stderr: '', interrupted: false } }))
  for (const id of ['toolu_f1', 'toolu_f2']) await $.tool.call({ tool: 'Bash', tool_use_id: id, command: `echo ${id}`, description: id })
  const leader = await mountTerminal($, { tool_use_id: 'toolu_f1', tool: 'Bash', input: { command: 'echo toolu_f1' }, isRunning: false, isInterrupted: false }, 'ToolUse')
  expect(await leader.find({ text: '2 shell commands, 1 failed' })).toBeDefined()
  expect(await leader.find({ text: 'toolu_f2 (failed)' })).toBeDefined()
})

test('langue: valeur non chaîne, le mod se charge et affiche en français', { options: { langue: 1 } }, async ($, on) => {
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: 'diff du moteur' }))
  const ui = await mountTerminal($, { tool_use_id: 'toolu_n1', tool: 'Edit', output: editOutputEn })
  expect(await ui.find({ text: 'Modifié panier.py (+3 −1) · /details ou /diff pour voir' })).toBeDefined()
})
