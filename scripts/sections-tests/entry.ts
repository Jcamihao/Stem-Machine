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

declare const process: { stdout: { write(s: string): void } }
process.stdout.write(JSON.stringify({ total, fail }))
