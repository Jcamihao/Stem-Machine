import { existsSync, readFileSync, writeFileSync, rmSync, mkdirSync, openSync, readSync, closeSync } from 'fs'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { userDataDir } from './env'
import { DEFAULT_STEMS, type BeatGrid, type ChordMap, type MixState, type SectionMap, type Song } from '../shared/types'
import type { CorrectionEntry } from '../shared/sections'

// drives both the file-dialog filter and the pre-flight extension check in
// startLocalJob; anything here is fair game for ffmpeg to decode
export const AUDIO_EXTENSIONS = [
  'mp3',
  'wav',
  'm4a',
  'aac',
  'flac',
  'ogg',
  'opus',
  'wma',
  'aiff',
  'aif',
  'alac',
  'webm'
]

function libraryFile(): string {
  return join(userDataDir(), 'library.json')
}

function songsRoot(): string {
  return join(userDataDir(), 'songs')
}

export function songDir(videoId: string): string {
  return join(songsRoot(), videoId)
}

export function stemsDir(videoId: string): string {
  return join(songDir(videoId), 'stems')
}

export function mixWavPath(videoId: string): string {
  return join(songDir(videoId), 'mix.wav')
}

// grade do click inteligente (python/beats.py)
export function beatsPath(videoId: string): string {
  return join(songDir(videoId), 'beats.json')
}

// seções detectadas (python/sections.py), com as correções do usuário
export function sectionsPath(videoId: string): string {
  return join(songDir(videoId), 'sections.json')
}

export function loadSections(videoId: string): SectionMap | null {
  try {
    const data = JSON.parse(readFileSync(sectionsPath(videoId), 'utf8'))
    return Array.isArray(data.sections) ? data : null
  } catch {
    return null
  }
}

export function saveSections(videoId: string, map: SectionMap): void {
  writeFileSync(sectionsPath(videoId), JSON.stringify(map))
}

/* SE4a: a detecção bruta do modelo (sobrevive às correções até a próxima
   reanálise) e o log de correções derivado de cada save. Ficam na pasta da
   música: exportar o dataset de treino futuro é zipar as pastas */
export function sectionsRawPath(videoId: string): string {
  return join(songDir(videoId), 'sections.raw.json')
}

export function writeSectionsRaw(videoId: string, map: SectionMap): void {
  const raw = { version: 1, detectedAt: new Date().toISOString(), sections: map.sections }
  writeFileSync(sectionsRawPath(videoId), JSON.stringify(raw))
}

export function correctionsPath(videoId: string): string {
  return join(songDir(videoId), 'corrections.json')
}

// a reanálise zera o log: as correções valem contra o raw atual; misturar as
// velhas com um raw novo quebraria o replay
export function resetSectionCorrections(videoId: string): void {
  rmSync(correctionsPath(videoId), { force: true })
}

export function appendSectionCorrections(videoId: string, entry: CorrectionEntry): void {
  let list: CorrectionEntry[] = []
  try {
    const parsed = JSON.parse(readFileSync(correctionsPath(videoId), 'utf8'))
    if (Array.isArray(parsed)) list = parsed
  } catch {
    /* sem log ainda */
  }
  writeFileSync(correctionsPath(videoId), JSON.stringify([...list, entry]))
}

// acordes detectados (python/chords.py), com as correções do usuário
export function chordsPath(videoId: string): string {
  return join(songDir(videoId), 'chords.json')
}

export function loadChords(videoId: string): ChordMap | null {
  try {
    const data = JSON.parse(readFileSync(chordsPath(videoId), 'utf8'))
    return Array.isArray(data.chords) ? data : null
  } catch {
    return null
  }
}

export function saveChords(videoId: string, map: ChordMap): void {
  writeFileSync(chordsPath(videoId), JSON.stringify(map))
}

export function loadBeats(videoId: string): BeatGrid | null {
  try {
    const data = JSON.parse(readFileSync(beatsPath(videoId), 'utf8'))
    return Array.isArray(data.beats) && Array.isArray(data.downbeats) ? data : null
  } catch {
    return null
  }
}

// grade corrigida pelo usuário ("marcar o 1")
export function saveBeats(videoId: string, grid: BeatGrid): void {
  writeFileSync(beatsPath(videoId), JSON.stringify(grid))
}

// mixagem do usuário nesta música (volumes, mudos, pan, EQ, velocidade, tom...)
export function mixPath(videoId: string): string {
  return join(songDir(videoId), 'mix.json')
}

export function loadMix(videoId: string): MixState | null {
  try {
    const data = JSON.parse(readFileSync(mixPath(videoId), 'utf8'))
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

// null = volta ao padrão (apaga o arquivo)
export function saveMix(videoId: string, mix: MixState | null): void {
  if (!mix) rmSync(mixPath(videoId), { force: true })
  else writeFileSync(mixPath(videoId), JSON.stringify(mix))
}

export function rawDownloadPath(videoId: string): string {
  return join(songDir(videoId), 'raw.%(ext)s')
}

export function loadSongs(): Song[] {
  try {
    const raw = readFileSync(libraryFile(), 'utf8')
    const data = JSON.parse(raw)
    return Array.isArray(data.songs) ? data.songs : []
  } catch {
    return []
  }
}

export function saveSongs(songs: Song[]): void {
  mkdirSync(userDataDir(), { recursive: true })
  writeFileSync(libraryFile(), JSON.stringify({ songs }, null, 2))
}

export function upsertSong(song: Song): Song[] {
  const songs = loadSongs().filter((s) => s.videoId !== song.videoId)
  songs.unshift(song)
  saveSongs(songs)
  return songs
}

// atualiza a música sem mudar a posição dela na biblioteca
export function replaceSong(song: Song): Song[] {
  const songs = loadSongs().map((s) => (s.videoId === song.videoId ? song : s))
  saveSongs(songs)
  return songs
}

export function removeSong(videoId: string): Song[] {
  const songs = loadSongs().filter((s) => s.videoId !== videoId)
  saveSongs(songs)
  rmSync(songDir(videoId), { recursive: true, force: true })
  return songs
}

export function stemsFor(song?: Song | null): string[] {
  return song?.stems?.length ? song.stems : DEFAULT_STEMS
}

export function stemsPresent(videoId: string, stems: string[]): boolean {
  const dir = stemsDir(videoId)
  if (!existsSync(dir)) return false
  return stems.every((name) => existsSync(join(dir, `${name}.wav`)))
}

// duration of a PCM wav by walking its RIFF chunks — used for local files,
// which have no yt-dlp metadata to read the length from. Returns 0 when the
// header can't be parsed (the player recovers from the decoded buffers)
export function wavDuration(path: string): number {
  let fd: number | null = null
  try {
    fd = openSync(path, 'r')
    const header = Buffer.alloc(4096)
    const read = readSync(fd, header, 0, header.length, 0)
    if (
      read < 44 ||
      header.toString('ascii', 0, 4) !== 'RIFF' ||
      header.toString('ascii', 8, 12) !== 'WAVE'
    ) {
      return 0
    }
    let sampleRate = 0
    let channels = 0
    let bits = 0
    let off = 12
    while (off + 8 <= read) {
      const id = header.toString('ascii', off, off + 4)
      const size = header.readUInt32LE(off + 4)
      if (id === 'fmt ' && off + 24 <= read) {
        channels = header.readUInt16LE(off + 10)
        sampleRate = header.readUInt32LE(off + 12)
        bits = header.readUInt16LE(off + 22)
      } else if (id === 'data') {
        if (!sampleRate || !channels || !bits || size === 0) return 0
        return Math.round(size / ((sampleRate * channels * bits) / 8))
      }
      if (size === 0) return 0
      off += 8 + size + (size % 2)
    }
    return 0
  } catch {
    return 0
  } finally {
    if (fd !== null) closeSync(fd)
  }
}

export async function stemBuffers(videoId: string, stems?: string[]): Promise<Record<string, Uint8Array>> {
  const list = stems ?? stemsFor(loadSongs().find((s) => s.videoId === videoId))
  const dir = stemsDir(videoId)
  const out: Record<string, Uint8Array> = {}
  // async parallel reads so ~400MB of WAV doesn't block the main process
  await Promise.all(
    list.map(async (name) => {
      const file = join(dir, `${name}.wav`)
      if (!existsSync(file)) throw new Error(`Missing stem ${name} for ${videoId}`)
      out[name] = new Uint8Array(await readFile(file))
    })
  )
  return out
}
