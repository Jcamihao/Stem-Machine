// operações puras de cena (testáveis fora do app)
import type { Scene } from '../../../shared/types'

// move o item `i` para cima (-1) ou para baixo (+1); nas pontas não faz nada
export function moveSong(songs: string[], i: number, delta: -1 | 1): string[] {
  const j = i + delta
  if (i < 0 || i >= songs.length || j < 0 || j >= songs.length) return songs
  const next = [...songs]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

export function removeSong(songs: string[], i: number): string[] {
  return songs.filter((_, k) => k !== i)
}

// --- tom por linha do setlist (Scene.keys, paralelo a Scene.songs) ---

// o array de tons sempre com o mesmo tamanho de `songs`: completa com null, corta o
// que sobrou e joga fora valores inválidos; 0 vira null ("usa o tom salvo da música")
export function sceneKeys(scene: Scene): (number | null)[] {
  const raw = Array.isArray(scene.keys) ? scene.keys : []
  return scene.songs.map((_, i) => {
    const v = raw[i]
    return Number.isInteger(v) && Math.abs(v as number) <= 12 && (v as number) !== 0 ? (v as number) : null
  })
}

export function sceneKeyAt(scene: Scene, i: number): number | null {
  return sceneKeys(scene)[i] ?? null
}

// só grava `keys` se alguma linha tiver tom próprio (setlist sem mudanças fica como era)
function withKeys(scene: Scene, songs: string[], keys: (number | null)[]): Scene {
  const aligned = songs.map((_, i) => keys[i] ?? null) // keys alinhado ao novo songs
  const { keys: _dropped, ...rest } = scene // larga as keys velhas: abaixo só voltam se ainda houver
  const next: Scene = { ...rest, songs }
  return aligned.some((v) => v !== null) ? { ...next, keys: aligned } : next
}

export function sceneSetKey(scene: Scene, i: number, delta: number | null): Scene {
  const keys = sceneKeys(scene)
  if (i < 0 || i >= keys.length) return scene
  keys[i] = delta !== null && Number.isInteger(delta) && Math.abs(delta) <= 12 && delta !== 0 ? delta : null
  return withKeys(scene, scene.songs, keys)
}

export function sceneMoveSong(scene: Scene, i: number, delta: -1 | 1): Scene {
  const j = i + delta
  if (i < 0 || i >= scene.songs.length || j < 0 || j >= scene.songs.length) return scene
  const songs = moveSong(scene.songs, i, delta)
  const keys = sceneKeys(scene)
  ;[keys[i], keys[j]] = [keys[j], keys[i]]
  return withKeys(scene, songs, keys)
}

export function sceneRemoveSong(scene: Scene, i: number): Scene {
  return withKeys(scene, removeSong(scene.songs, i), sceneKeys(scene).filter((_, k) => k !== i))
}

export function sceneAddSong(scene: Scene, videoId: string): Scene {
  return withKeys(scene, [...scene.songs, videoId], sceneKeys(scene))
}

export function sceneMoveTo(scene: Scene, from: number, to: number): Scene {
  if (from === to || from < 0 || to < 0 || from >= scene.songs.length || to >= scene.songs.length) return scene
  const keys = sceneKeys(scene)
  const [k] = keys.splice(from, 1)
  keys.splice(to, 0, k)
  return withKeys(scene, moveTo(scene.songs, from, to), keys)
}

// próxima/anterior dentro da cena, ignorando músicas que saíram da biblioteca;
// null = chegou na ponta
export function stepSong(scene: Scene, from: number, delta: -1 | 1, exists: (id: string) => boolean): number | null {
  for (let i = from + delta; i >= 0 && i < scene.songs.length; i += delta) {
    if (exists(scene.songs[i])) return i
  }
  return null
}

export function newSceneId(): string {
  return `scene-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

// uma música do setlist com o que o músico precisa ver: tom (já com a transposição salva), BPM e duração
export interface SceneSong {
  id: string
  title: string
  key: string | null
  bpm: number | null
  duration: number // segundos
  missing?: boolean // saiu da biblioteca
}

// arrastar: leva o item `from` para a posição `to` (os outros se ajeitam)
export function moveTo<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

// "24 min" ou "1 h 05 min"
export function fmtTotal(seconds: number): string {
  const min = Math.round(seconds / 60)
  if (min < 60) return `${min} min`
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`
}

const norm = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// busca sem acento e sem diferença de maiúscula; todas as palavras precisam aparecer
export function filterSongs<T extends { title: string }>(songs: T[], query: string): T[] {
  const words = norm(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return songs
  return songs.filter((s) => {
    const t = norm(s.title)
    return words.every((w) => t.includes(w))
  })
}

// nome que não repete os que já existem: "Culto 31/10", "Culto 31/10 (2)"...
function unique(base: string, existing: string[]): string {
  const taken = new Set(existing)
  if (!taken.has(base)) return base
  for (let n = 2; ; n++) if (!taken.has(`${base} (${n})`)) return `${base} (${n})`
}

export function todayName(date: Date, existing: string[]): string {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  return unique(`Culto ${dd}/${mm}`, existing)
}

export function copyName(name: string, existing: string[]): string {
  return unique(`${name} (cópia)`, existing)
}

// o que o player precisa saber da cena em andamento
export interface SceneView {
  name: string
  index: number
  total: number
  keyDelta: number | null // tom extra da linha atual (S5); null = usa o tom salvo da música
  songs: SceneSong[] // todas as músicas na ordem, para a gaveta do setlist
  onPrev?: () => void
  onNext?: () => void
  onJump: (index: number) => void
}
