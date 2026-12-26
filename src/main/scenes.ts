// cenas (setlist): lista de músicas na ordem do culto/show. Só guarda os ids da
// biblioteca; o tom de cada música vem da mixagem salva dela
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { userDataDir } from './env'
import type { Scene } from '../shared/types'

function scenesFile(): string {
  return join(userDataDir(), 'scenes.json')
}

// valida o que vem do disco ou da interface: nada além de id, nome curto, ids de músicas
// e o tom extra do setlist (keys), sempre alinhado a `songs`
// exportado para os testes (scripts/scenes-tests): valida o que vem do disco/interface
export function clean(raw: unknown): Scene[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: Scene[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue
    const { id, name, songs, keys } = r as Partial<Scene>
    if (typeof id !== 'string' || !id || seen.has(id)) continue
    seen.add(id)
    const songIds = Array.isArray(songs) ? songs.filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length < 200) : []
    const scene: Scene = {
      id,
      name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : 'Cena',
      songs: songIds
    }
    // keys: um valor por música (inteiro -12..12 ou null); 0 vira null ("usa o tom salvo")
    if (Array.isArray(keys)) {
      const aligned: (number | null)[] = songIds.map((_, i) => {
        const v = keys[i]
        return Number.isInteger(v) && Math.abs(v as number) <= 12 && (v as number) !== 0 ? (v as number) : null
      })
      if (aligned.some((v) => v !== null)) scene.keys = aligned
    }
    out.push(scene)
  }
  return out
}

export function loadScenes(): Scene[] {
  try {
    return clean(JSON.parse(readFileSync(scenesFile(), 'utf8')))
  } catch {
    return []
  }
}

export function saveScenes(scenes: unknown): Scene[] {
  const next = clean(scenes)
  writeFileSync(scenesFile(), JSON.stringify(next, null, 2))
  return next
}
