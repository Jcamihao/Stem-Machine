import type { BeatGrid } from '../../../shared/types'

const nearestIndex = (times: number[], t: number): number => {
  let best = 0
  for (let i = 1; i < times.length; i++) if (Math.abs(times[i] - t) < Math.abs(times[best] - t)) best = i
  return best
}

export const snapTo = (times: number[], t: number): number => (times.length ? times[nearestIndex(times, t)] : t)

/* onde a seção começa no compasso: o detector marca onde ela começa a SOAR, e o
   cantor costuma entrar antes do "1" (anacruse). Então a entrada é o primeiro "1"
   do click a partir do início marcado, tolerando até meio tempo de atraso */
export function sectionEntry(start: number, grid: BeatGrid): number | null {
  const beat = 60 / grid.bpm
  return grid.downbeats.find((t) => t >= start - 0.5 * beat) ?? null
}

/* "marcar o 1": a batida do click mais próxima de `at` vira o "1" e os compassos
   seguem de 4 em 4 a partir dela. Só daqui para frente (o que veio antes fica
   como estava) ou na música toda */
export function markDownbeat(grid: BeatGrid, at: number, wholeSong: boolean): BeatGrid {
  if (!grid.beats.length) return grid
  const perBar = grid.beatsPerBar || 4
  const i0 = nearestIndex(grid.beats, at)
  const t0 = grid.beats[i0]
  const kept = wholeSong ? [] : grid.downbeats.filter((t) => t < t0 - 0.05)
  const marked = grid.beats.filter((_, i) => (wholeSong || i >= i0) && (((i - i0) % perBar) + perBar) % perBar === 0)
  return { ...grid, edited: true, downbeats: [...kept, ...marked] }
}

// os helpers de edição de seção vivem em shared/sections.ts desde 0.17.0 (o processo
// principal também os usa para derivar o log de correções); reexportados para os imports
// do player e dos testes continuarem iguais
export {
  moveBoundary,
  splitAt,
  mergeWithNext,
  removeSection,
  renameSection,
  createSection
} from '../../../shared/sections'

