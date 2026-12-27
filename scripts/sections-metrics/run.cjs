/* SE4b: métricas do log de correções (SE4a). Rodar na máquina da biblioteca:
   node scripts/sections-metrics/run.cjs <pasta-de-dados> [videoId]
   <pasta-de-dados> = %APPDATA%\Stem-Machine no Windows (tem library.json e songs/).
   Lê sections.raw.json (o que o modelo disse), corrections.json (o que você corrigiu)
   e beats.json (para medir se o limite corrigido caiu no "1"). Nada sai da máquina. */
const fs = require('fs')
const path = require('path')

const dir = process.argv[2]
if (!dir) {
  console.log('uso: node scripts/sections-metrics/run.cjs <pasta-de-dados> [videoId]')
  process.exit(1)
}

const PT = {
  intro: 'Intro',
  verse: 'Verso',
  prechorus: 'Pré-refrão',
  chorus: 'Refrão',
  bridge: 'Ponte',
  solo: 'Solo',
  inst: 'Instrumental',
  break: 'Pausa',
  outro: 'Final'
}
const name = (l) => (l.startsWith('txt:') ? '“' + l.slice(4) + '”' : PT[l] || l)
const readJson = (p) => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'))
  } catch {
    return null
  }
}
const fmt = (n) => (n >= 0 ? '+' : '') + n.toFixed(2)

const lib = readJson(path.join(dir, 'library.json'))
if (!lib) {
  console.log('library.json não encontrado em', dir)
  process.exit(1)
}
const only = process.argv[3]
const songs = only ? lib.filter((s) => s.videoId === only) : lib

// acumulados globais
const confusao = new Map() // "de → para" => nº de renomeios
const moveDeltas = []
let movesEmUm = 0
let movesComGrade = 0
let totalCorrecoes = 0
let musicasComDados = 0
let musicasSemRaw = 0

for (const song of songs) {
  const folder = path.join(dir, 'songs', song.videoId)
  const raw = readJson(path.join(folder, 'sections.raw.json'))
  const corrections = readJson(path.join(folder, 'corrections.json'))
  if (!raw) {
    musicasSemRaw++
    continue
  }
  const entries = Array.isArray(corrections) ? corrections : []
  const counts = { move: 0, split: 0, merge: 0, remove: 0, rename: 0, create: 0, color: 0, rewrite: 0 }
  const beats = readJson(path.join(folder, 'beats.json'))
  const downbeats = beats && Array.isArray(beats.downbeats) ? beats.downbeats : null
  const songMoves = []
  for (const e of entries) {
    for (const o of e.ops || []) {
      counts[o.op] = (counts[o.op] || 0) + 1
      if (o.op === 'move') {
        const d = o.to - o.from
        moveDeltas.push(d)
        songMoves.push(d)
        if (downbeats?.length) {
          movesComGrade++
          const dist = Math.min(...downbeats.map((t) => Math.abs(t - o.to)))
          if (dist <= 0.05) movesEmUm++
        }
      }
      if (o.op === 'rename') {
        const k = `${name(o.from)} → ${name(o.to)}`
        confusao.set(k, (confusao.get(k) || 0) + 1)
      }
    }
  }
  const corrigidas = counts.move + counts.split + counts.merge + counts.remove + counts.rename + counts.create
  totalCorrecoes += corrigidas
  musicasComDados++
  const durMin = (raw.sections.at(-1)?.end || 0) / 60
  console.log(`\n${song.title} (${song.videoId.slice(0, 12)}…) — ${raw.sections.length} partes detectadas, ${durMin.toFixed(1)} min`)
  if (!corrigidas) {
    console.log('  sem correções registradas')
    continue
  }
  console.log(
    `  ${corrigidas} correções (${(corrigidas / Math.max(durMin, 0.1)).toFixed(1)}/min): ` +
      `move ${counts.move}, split ${counts.split}, merge ${counts.merge}, rename ${counts.rename}, ` +
      `create ${counts.create}, remove ${counts.remove}` +
      (counts.rewrite ? `, rewrite ${counts.rewrite}` : '')
  )
  if (songMoves.length) {
    const abs = songMoves.map(Math.abs).sort((a, b) => a - b)
    console.log(`  limites movidos: mediana ${abs[(abs.length - 1) >> 1].toFixed(2)} s, maior ${abs.at(-1).toFixed(2)} s`)
  }
  const renames = (entries.flatMap((e) => e.ops) || []).filter((o) => o.op === 'rename')
  for (const o of renames) console.log(`  renomeou ${name(o.from)} → ${name(o.to)}`)
}

console.log('\n===== TOTAL =====')
console.log(`${musicasComDados} músicas com log (de ${songs.length}; ${musicasSemRaw} sem raw = detectadas antes da 0.17.0)`)
console.log(`${totalCorrecoes} correções registradas`)
if (moveDeltas.length) {
  const abs = moveDeltas.map(Math.abs).sort((a, b) => a - b)
  const mediana = abs[(abs.length - 1) >> 1]
  const p25 = abs[Math.floor(abs.length * 0.25)]
  console.log(`limites movidos: mediana ${mediana.toFixed(2)} s (¼ abaixo de ${p25.toFixed(2)} s)`)
  console.log(
    `  → se a mediana é pequena, o modelo erra o limite por pouco; encaixar no "1" do compasso resolveria parte`
  )
}
if (movesComGrade) {
  console.log(`dos moves com grade de batidas: ${movesEmUm}/${movesComGrade} caíram em um "1" (±50 ms)`)
  console.log('  → % alto justifica encaixar limites detectados automaticamente no "1" (SE4c)')
}
const topConf = [...confusao.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
if (topConf.length) {
  console.log('renomeios mais frequentes (o modelo chama de X, você usa Y):')
  for (const [k, n] of topConf) console.log(`  ${n}× ${k}`)
  console.log('  → regras de renomeio no pós-processamento são baratas (SE4c)')
}
if (!totalCorrecoes) console.log('sem correções ainda: continue editando as partes — o log é o dado que falta')
