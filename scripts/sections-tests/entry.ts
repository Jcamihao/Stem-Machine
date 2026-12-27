// Testes de SE1 (parte personalizada): createSection/renameSection de edits.ts e os
// helpers de nome/cor de shared/sections.ts. Rodar: node scripts/sections-tests/run.cjs
import { createSection, renameSection } from '../../src/renderer/src/lib/edits'
import { customLabel, customName, isCustomLabel, colorForName, sectionColor, CUSTOM_COLORS } from '../../src/shared/sections'
import type { Section } from '../../src/shared/types'

const fail: string[] = []
let total = 0
const eq = (name: string, got: unknown, want: unknown): void => {
  total++
  const a = JSON.stringify(got)
  const b = JSON.stringify(want)
  if (a !== b) fail.push(`${name}: ganhou ${a}, queria ${b}`)
}

// --- shared/sections.ts ---
eq('roundtrip txt:', customName(customLabel('Fingerstyle')), 'Fingerstyle')
eq('chave fixa não é custom', isCustomLabel('chorus'), false)
eq('nome trim no rótulo', customName(customLabel('  Ponte 2  ')), 'Ponte 2')
eq('cor estável pelo nome', colorForName('Fingerstyle'), colorForName('Fingerstyle'))
eq('cor da paleta', CUSTOM_COLORS.includes(colorForName('qualquer')), true)
eq('cor escolhida vence', sectionColor('txt:Foo', '#123456'), '#123456')
eq('sem cor escolhida: estável', sectionColor('txt:Foo'), colorForName('Foo'))
eq('chave fixa não tem cor aqui', sectionColor('chorus'), null)

// --- edits.ts: renameSection com cor ---
const base: Section[] = [
  { start: 0, end: 30, label: 'intro' },
  { start: 30, end: 60, label: 'verse' },
  { start: 60, end: 90, label: 'chorus' }
]
const r1 = renameSection(base, 1, customLabel('Ponte 2'), '#f0a63a')
eq('renomear com cor', r1[1], { start: 30, end: 60, label: 'txt:Ponte 2', color: '#f0a63a' })
eq('original intacto', base[1], { start: 30, end: 60, label: 'verse' })
const r2 = renameSection(r1, 1, 'bridge', null)
eq('voltar a chave fixa limpa cor', r2[1], { start: 30, end: 60, label: 'bridge' })
const r3 = renameSection(r1, 1, customLabel('Ponte 3'))
eq('sem color: mantém a escolhida', r3[1], { start: 30, end: 60, label: 'txt:Ponte 3', color: '#f0a63a' })

// --- edits.ts: createSection ---
// [10,20] dentro de intro: intro vira 0–10 + nova + 20–30
const c1 = createSection(base, 10, 20, customLabel('Break'), '#3ecf8e')
eq('criada entra no meio', c1, [
  { start: 0, end: 10, label: 'intro' },
  { start: 10, end: 20, label: 'txt:Break', color: '#3ecf8e' },
  { start: 20, end: 30, label: 'intro' },
  { start: 30, end: 60, label: 'verse' },
  { start: 60, end: 90, label: 'chorus' }
])
// [25,35] cruza intro e verse: cada uma perde só o pedaço coberto
eq('cruzando duas partes', createSection(base, 25, 35, customLabel('X')).map((s) => [s.start, s.end, s.label]), [
  [0, 25, 'intro'],
  [25, 35, 'txt:X'],
  [35, 60, 'verse'],
  [60, 90, 'chorus']
])
// cobrindo uma parte inteira: ela some, a nova ocupa o lugar
eq('substitui uma parte inteira', createSection(base, 30, 60, customLabel('Solo livre')).map((s) => [s.start, s.end]), [
  [0, 30],
  [30, 60],
  [60, 90]
])
// no começo e no fim da música
eq('no começo', createSection(base, 0, 5, customLabel('Gritinho'))[0], { start: 0, end: 5, label: 'txt:Gritinho' })
eq('no fim', createSection(base, 85, 90, customLabel('Tag'))[3], { start: 85, end: 90, label: 'txt:Tag' })
// minúscula não cria nada
eq('menor que 0,5 s: ignora', createSection(base, 40, 40.3, customLabel('Nada')), base)
// a soma continua cobrindo a música toda, sem buraco nem sobreposição
const cover = (list: Section[]): [number, number][] => list.map((s) => [s.start, s.end])
const gaps = (list: Section[]): number => {
  let bad = 0
  for (let i = 1; i < list.length; i++) if (Math.abs(list[i].start - list[i - 1].end) > 1e-9) bad++
  return bad
}
eq('sem buraco depois de criar', gaps(createSection(base, 5, 80, customLabel('Meio'))), 0)
eq('cobertura igual', cover(createSection(base, 5, 80, customLabel('Meio'))).length, 3)
// sem cor: objeto sem a chave color
eq('sem cor: sem a chave', createSection(base, 40, 50, customLabel('Y'))[2], { start: 40, end: 50, label: 'txt:Y' })

// SE2: labelMatches casa nome fixo exato e nome livre sem o prefixo, sem diferenciar maiúscula
import { labelMatches } from '../../src/shared/sections'
import { actionToCommand } from '../../src/renderer/src/lib/midi'
import { isMidiAction, cleanMidiMap, midiActionLabel, nextCustomId } from '../../src/shared/midi'

eq('casa label exato', labelMatches('txt:Fingerstyle', 'txt:Fingerstyle'), true)
eq('casa nome livre sem prefixo', labelMatches('txt:Fingerstyle', 'fingerstyle'), true)
eq('fixo só casa exato', labelMatches('chorus', 'Chorus'), false)
eq('fixo casa a chave', labelMatches('chorus', 'chorus'), true)
eq('não casa nome errado', labelMatches('txt:Fingerstyle', 'ponte'), false)
eq('comando MIDI do txt:', actionToCommand('next:txt:Fingerstyle'), { type: 'goToNext', label: 'txt:Fingerstyle' })
eq('comando MIDI fixo continua', actionToCommand('next:chorus'), { type: 'goToNext', label: 'chorus' })
eq('ação txt é válida', isMidiAction('next:txt:Fingerstyle'), true)
eq('ação inventada não é válida', isMidiAction('next:zz'), false)
eq('txt vazio não é válido', isMidiAction('next:txt:'), false)
eq('mapa mantém a txt', cleanMidiMap({ 'note:1:60': 'next:txt:Ponte 2', 'note:1:61': 'next:zz' }), { 'note:1:60': 'next:txt:Ponte 2' })
eq('nome da ação na tela', midiActionLabel('next:txt:Foo'), 'Ir para o próximo: Foo (personalizada)')
eq('id da ação', nextCustomId(customLabel('Foo')), 'next:txt:Foo')

// --- SE4a: deriveSectionOps (log de correções) ---
import { moveBoundary, splitAt, mergeWithNext, removeSection, deriveSectionOps } from '../../src/shared/sections'

const base3: Section[] = [
  { start: 0, end: 30, label: 'intro' },
  { start: 30, end: 60, label: 'verse' },
  { start: 60, end: 90, label: 'chorus' }
]

eq('nada mudou → sem ops', deriveSectionOps(base3, base3.map((s) => ({ ...s }))), [])
eq('move', deriveSectionOps(base3, moveBoundary(base3, 1, 33.5)), [{ op: 'move', i: 1, from: 30, to: 33.5 }])
eq(
  'move além do limite ainda é move (clamp)',
  deriveSectionOps(base3, moveBoundary(base3, 1, 999)),
  [{ op: 'move', i: 1, from: 30, to: 59.5 }]
)
eq('split', deriveSectionOps(base3, splitAt(base3, 75)), [{ op: 'split', i: 2, at: 75 }])
eq('merge', deriveSectionOps(base3, mergeWithNext(base3, 0)), [{ op: 'merge', i: 0 }])
// remover do meio = juntar à anterior (indistinguível; ver comentário em shared/sections.ts)
eq('remove do meio deriva como merge', deriveSectionOps(base3, removeSection(base3, 1)), [{ op: 'merge', i: 0 }])
eq('remove da primeira tem op próprio', deriveSectionOps(base3, removeSection(base3, 0)), [
  { op: 'remove', i: 0, label: 'intro' }
])
eq('rename', deriveSectionOps(base3, renameSection(base3, 1, 'prechorus')), [
  { op: 'rename', i: 1, from: 'verse', to: 'prechorus' }
])
eq('só cor → color', deriveSectionOps(base3, renameSection(base3, 1, 'verse', '#123456')), [{ op: 'color', i: 1 }])
eq('create', deriveSectionOps(base3, createSection(base3, 35, 55, 'txt:Break')), [
  { op: 'create', start: 35, end: 55, label: 'txt:Break' }
])
// duas mudanças de uma vez (undo/redo pode fazer isso): nenhuma das 7 formas reproduz → rewrite
const twoMoves = moveBoundary(moveBoundary(base3, 1, 33.5), 2, 66)
eq('mudança dupla → rewrite', deriveSectionOps(base3, twoMoves).map((o) => o.op), ['rewrite'])
eq('rewrite carrega o snapshot', deriveSectionOps(base3, twoMoves)[0].sections, twoMoves)
eq('sem mapa anterior → rewrite', deriveSectionOps([], base3).map((o) => o.op), ['rewrite'])

declare const process: { stdout: { write(s: string): void } }
process.stdout.write(JSON.stringify({ total, fail }))
