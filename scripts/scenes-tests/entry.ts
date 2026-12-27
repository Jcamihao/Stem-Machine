// Testes do tom por linha do setlist (S5): operações puras de lib/scenes.ts e a
// sanitização de main/scenes.ts. Rodar: node scripts/scenes-tests/run.cjs
import type { Scene } from '../../src/shared/types'
import { sceneAddSong, sceneKeyAt, sceneKeys, sceneMoveSong, sceneMoveTo, sceneRemoveSong, sceneSetKey } from '../../src/renderer/src/lib/scenes'
import { clean } from '../../src/main/scenes'

const fail: string[] = []
let total = 0
const eq = (name: string, got: unknown, want: unknown): void => {
  total++
  const a = JSON.stringify(got)
  const b = JSON.stringify(want)
  if (a !== b) fail.push(`${name}: ganhou ${a}, queria ${b}`)
}

// --- lib/scenes.ts ---

// alinhamento: falta completa com null, sobra corta, inválido e 0 viram null
const base: Scene = { id: 's', name: 'S', songs: ['a', 'b', 'c'] }
eq('keys ausentes = tudo null', sceneKeys(base), [null, null, null])
eq('keys curto é completado', sceneKeys({ ...base, keys: [2] }), [2, null, null])
eq('keys longo é cortado', sceneKeys({ ...base, keys: [1, 2, 3, 4] }), [1, 2, 3])
eq('valores inválidos viram null', sceneKeys({ ...base, keys: [1.5, 'x', null] }), [null, null, null])
eq('0 vira null (usa o tom salvo)', sceneKeys({ ...base, keys: [0, 12, -12] }), [null, 12, -12])
eq('sceneKeyAt fora do range', sceneKeyAt(base, 9), null)

// set/clarear
let sc = sceneSetKey(base, 0, 2)
eq('sceneSetKey grava', sc.keys, [2, null, null])
eq('sceneSetKey lido', sceneKeyAt(sc, 0), 2)
sc = sceneSetKey(sc, 0, 0)
eq('voltar a 0 apaga keys', sc.keys, undefined)
sc = sceneSetKey(base, 1, 99)
eq('fora do limite não grava', sceneKeyAt(sc, 1), null)
sc = sceneSetKey(base, 1, -2)
eq('linha sem keys ganha array alinhado', sc.keys, [null, -2, null])

// mover, tirar, adicionar, arrastar — sempre com keys junto
const two: Scene = { id: 's', name: 'S', songs: ['a', 'b', 'c'], keys: [2, null, -1] }
eq('mover desce com o tom', sceneMoveSong(two, 0, 1).keys, [null, 2, -1])
eq('mover na ponta não muda', sceneMoveSong(two, 2, 1), two)
eq('mover mantém a ordem nova', sceneMoveSong(two, 0, 1).songs, ['b', 'a', 'c'])
eq('tirar do meio tira o tom', sceneRemoveSong(two, 1).keys, [2, -1])
eq('tirar o último tom apaga keys', sceneRemoveSong({ id: 's', name: 'S', songs: ['a', 'b'], keys: [null, 3] }, 1).keys, undefined)
eq('adicionar completa com null', sceneAddSong(two, 'd').keys, [2, null, -1, null])
eq('arrastar leva o tom', sceneMoveTo(two, 2, 0).keys, [-1, 2, null])
eq('arrastar move a música', sceneMoveTo(two, 2, 0).songs, ['c', 'a', 'b'])

// duplicar (o painel copia {...cena, keys: sceneKeys(cena)})
const dup: Scene = { ...two, id: 'n', name: 'Cópia', keys: sceneKeys(two) }
eq('duplicar copia os tons', sceneKeys(dup), [2, null, -1])
const dupMoved = sceneMoveSong(dup, 0, 1)
eq('mexer na cópia não mexe no original', sceneKeys(two), [2, null, -1])
eq('cópia moveu igual', dupMoved.keys, sceneMoveSong(two, 0, 1).keys)

// --- main/scenes.ts: clean() ---

eq('clean mantém keys válidos', clean([{ id: 's', name: 'S', songs: ['a', 'b'], keys: [2, null] }]), [
  { id: 's', name: 'S', songs: ['a', 'b'], keys: [2, null] }
])
eq('clean alinha keys ao songs', clean([{ id: 's', name: 'S', songs: ['a', 'b'], keys: [2, 1, -3] }]), [
  { id: 's', name: 'S', songs: ['a', 'b'], keys: [2, 1] }
])
eq('clean completa keys faltando', clean([{ id: 's', name: 'S', songs: ['a', 'b'], keys: [2] }]), [
  { id: 's', name: 'S', songs: ['a', 'b'], keys: [2, null] }
])
eq('clean joga fora lixo', clean([{ id: 's', name: 'S', songs: ['a', 'b'], keys: ['x', 2.5, true] }]), [
  { id: 's', name: 'S', songs: ['a', 'b'] }
])
eq('clean sem keys fica como era', clean([{ id: 's', name: 'S', songs: ['a'] }]), [{ id: 's', name: 'S', songs: ['a'] }])
eq('clean zera 0', clean([{ id: 's', name: 'S', songs: ['a', 'b'], keys: [0, -1] }]), [
  { id: 's', name: 'S', songs: ['a', 'b'], keys: [null, -1] }
])

// relatório para o run.cjs
const results = { total, fail }

declare const process: { stdout: { write(s: string): void } }
process.stdout.write(JSON.stringify(results))
