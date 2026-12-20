import { expect, mock, test } from 'claude-code/testing'

import { summarizeEdit, summarizeShell } from './register'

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
