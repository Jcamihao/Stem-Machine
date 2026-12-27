// parte personalizada (SE1): o label guarda "txt:<nome livre>", o mesmo padrão dos
// acordes editados à mão ("txt:Gm7"). As 9 chaves fixas continuam puras.
export const TXT_PREFIX = 'txt:'

export const isCustomLabel = (label: string): boolean => label.startsWith(TXT_PREFIX)

// nome livre de um label personalizado; null = chave fixa (intro, verse...)
export const customName = (label: string): string | null =>
  label.startsWith(TXT_PREFIX) ? label.slice(TXT_PREFIX.length) : null

export const customLabel = (name: string): string => TXT_PREFIX + name.trim()

// cores oferecidas na paleta de "Renomear/Criar parte" (diferem bem das 9 fixas)
export const CUSTOM_COLORS = ['#f0a63a', '#3ecf8e', '#c65cff', '#ff7a90', '#53b7ff', '#d6e04a', '#ff6565', '#9adccb']

// cor estável para nome sem cor escolhida: o mesmo nome dá sempre na mesma cor
export function colorForName(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return CUSTOM_COLORS[h % CUSTOM_COLORS.length]
}

// cor para pintar a seção: a escolhida, ou a estável pelo nome; as 9 fixas vêm de SectionBar
export function sectionColor(label: string, color?: string): string | null {
  const name = customName(label)
  if (name === null) return null
  return color ?? colorForName(name)
}

// SE2: "ir para o próximo <nome>" casa o label exato ou o nome livre sem o prefixo,
// sem diferenciar maiúscula (o nome digitado no MIDI pode não ter o acento exato)
export function labelMatches(label: string, want: string): boolean {
  if (label === want) return true
  const name = customName(label)
  return name !== null && name.toLowerCase() === want.trim().toLowerCase()
}

/* ---- edição de seções (antes em lib/edits.ts; movido para cá na 0.17.0 porque o
   processo principal também usa: cada save deriva os ops para o log de correções) ---- */

import type { Section } from './types'

const MIN_SECTION = 0.5 // segundos: uma seção nunca fica menor que isso

// move o começo da seção i (e o fim da anterior junto), sem deixar nenhuma minúscula
export function moveBoundary(sections: Section[], i: number, t: number): Section[] {
  if (i <= 0 || i >= sections.length) return sections
  const lo = sections[i - 1].start + MIN_SECTION
  const hi = sections[i].end - MIN_SECTION
  const at = Math.max(lo, Math.min(hi, t))
  return sections.map((s, k) => (k === i - 1 ? { ...s, end: at } : k === i ? { ...s, start: at } : s))
}

// divide a seção que contém `t` em duas com o mesmo nome (depois é só renomear)
export function splitAt(sections: Section[], t: number): Section[] {
  const i = sections.findIndex((s) => t > s.start + MIN_SECTION && t < s.end - MIN_SECTION)
  if (i < 0) return sections
  const s = sections[i]
  return [...sections.slice(0, i), { ...s, end: t }, { ...s, start: t }, ...sections.slice(i + 1)]
}

// junta a seção i com a seguinte (fica o nome da primeira)
export function mergeWithNext(sections: Section[], i: number): Section[] {
  if (i < 0 || i >= sections.length - 1) return sections
  const merged = { ...sections[i], end: sections[i + 1].end }
  return [...sections.slice(0, i), merged, ...sections.slice(i + 2)]
}

// exclui a seção i: o tempo dela vai para a anterior (ou para a seguinte, se for a primeira)
export function removeSection(sections: Section[], i: number): Section[] {
  if (sections.length <= 1 || i < 0 || i >= sections.length) return sections
  if (i === 0) return [{ ...sections[1], start: sections[0].start }, ...sections.slice(2)]
  return sections
    .map((s, k) => (k === i - 1 ? { ...s, end: sections[i].end } : s))
    .filter((_, k) => k !== i)
}

// renomear: color = null limpa a cor (voltou a chave fixa), string define, undefined mantém
export function renameSection(sections: Section[], i: number, label: string, color?: string | null): Section[] {
  return sections.map((s, k) => {
    if (k !== i) return s
    const next = { ...s, label }
    if (color === null) delete next.color
    else if (color !== undefined) next.color = color
    return next
  })
}

// cria uma parte [start, end] do zero tirando o tempo das partes cobertas
// (a soma continua cobrindo a música toda; snap é responsabilidade de quem chama)
export function createSection(sections: Section[], start: number, end: number, label: string, color?: string): Section[] {
  if (end - start < MIN_SECTION) return sections
  const out: Section[] = []
  for (const s of sections) {
    if (s.end <= start || s.start >= end) {
      out.push(s)
      continue
    }
    if (s.start < start) out.push({ ...s, end: start })
    if (s.end > end) out.push({ ...s, start: end })
  }
  // entra cronologicamente: depois dos pedaços que terminam em `start`, antes dos que começam em `end`
  const at = out.findIndex((s) => s.start >= end)
  const made: Section = { start, end, label, ...(color ? { color } : {}) }
  return at < 0 ? [...out, made] : [...out.slice(0, at), made, ...out.slice(at)]
}

/* ---- SE4a: log de correções. O save compara o mapa anterior com o novo e deriva
   os ops. Cada save do player é UMA edição, então testamos os helpers acima em
   ordem: o que reproduz `next` a partir de `prev` é o op feito. Nota honesta:
   remover uma parte do meio é indistinguível de juntá-la à anterior (o resultado
   é o mesmo), então isso aparece como 'merge'; remover a PRIMEIRA tem resultado
   próprio e aparece como 'remove'. Nada reproduz `next` (mudança múltipla, ex.:
   reordenação) → 'rewrite' com o snapshot, que mantém o replay possível. ---- */

export type SectionOp =
  | { op: 'move'; i: number; from: number; to: number }
  | { op: 'split'; i: number; at: number }
  | { op: 'merge'; i: number }
  | { op: 'remove'; i: number; label: string }
  | { op: 'rename'; i: number; from: string; to: string }
  | { op: 'color'; i: number }
  | { op: 'create'; start: number; end: number; label: string }
  | { op: 'rewrite'; sections: Section[] }

export interface CorrectionEntry {
  at: string // ISO; o momento do save
  ops: SectionOp[]
}

const sameMap = (a: Section[], b: Section[]): boolean => JSON.stringify(a) === JSON.stringify(b)

export function deriveSectionOps(prev: Section[], next: Section[]): SectionOp[] {
  if (sameMap(prev, next)) return []
  // mover limite i: moveBoundary força o índice que muda, sem ambiguidade
  for (let i = 1; i < prev.length; i++)
    if (sameMap(moveBoundary(prev, i, next[i]?.start ?? -1), next))
      return [{ op: 'move', i, from: prev[i].start, to: next[i].start }]
  // renomear ou só trocar cor: mesmo mapa de tempos, um índice mudado
  const spansEqual =
    prev.length === next.length && prev.every((s, i) => s.start === next[i].start && s.end === next[i].end)
  if (spansEqual) {
    const diff: number[] = []
    prev.forEach((s, i) => {
      if (s.label !== next[i].label || s.color !== next[i].color) diff.push(i)
    })
    if (diff.length === 1) {
      const i = diff[0]
      if (prev[i].label !== next[i].label) return [{ op: 'rename', i, from: prev[i].label, to: next[i].label }]
      return [{ op: 'color', i }]
    }
  }
  // dividir: tenta cada limite interno de `next` como o corte
  for (let i = 1; i < next.length; i++) {
    const cut = next[i].start
    if (sameMap(splitAt(prev, cut), next)) {
      const at = prev.findIndex((s) => cut > s.start + MIN_SECTION && cut < s.end - MIN_SECTION)
      return [{ op: 'split', i: at, at: cut }]
    }
  }
  for (let i = 0; i < prev.length - 1; i++)
    if (sameMap(mergeWithNext(prev, i), next)) return [{ op: 'merge', i }]
  for (let i = 0; i < prev.length; i++)
    if (sameMap(removeSection(prev, i), next)) return [{ op: 'remove', i, label: prev[i].label }]
  // criar: cada parte nova de `next` é candidata (as demais já existiam iguais)
  for (let j = 0; j < next.length; j++) {
    const cand = next[j]
    if (prev.some((s) => s.start === cand.start && s.end === cand.end)) continue
    if (sameMap(createSection(prev, cand.start, cand.end, cand.label, cand.color), next))
      return [{ op: 'create', start: cand.start, end: cand.end, label: cand.label }]
  }
  return [{ op: 'rewrite', sections: next }]
}
