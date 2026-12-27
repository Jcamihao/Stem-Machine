// Testes do tom por linha do setlist (S5). Uso: node scripts/scenes-tests/run.cjs (Node 24)
// Bundla entry.ts (funções puras, sem DOM) e roda no próprio Node; saída 0 = tudo ok.
const fs = require('fs'); const os = require('os'); const path = require('path'); const { spawnSync } = require('child_process')
const { build } = require(path.join(__dirname, '../../node_modules/esbuild'))
;(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-scenes-'))
  const out = path.join(dir, 'tests.cjs')
  await build({
    entryPoints: [path.join(__dirname, 'entry.ts')],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    external: [],
    alias: { electron: path.join(__dirname, 'stub-electron.cjs') },
    outfile: out,
    logLevel: 'error'
  })
  const r = spawnSync(process.execPath, [out], { encoding: 'utf8' })
  let res = null
  try { res = JSON.parse(r.stdout) } catch {}
  if (!res) {
    console.log('ERRO ao rodar os testes:', r.stdout, r.stderr)
    process.exit(1)
  }
  for (const f of res.fail) console.log('FAIL', f)
  console.log(`${res.total - res.fail.length}/${res.total} ok`)
  process.exit(res.fail.length === 0 ? 0 : 1)
})()
