# Testes do tom por linha do setlist (S5)

Checam as operações puras de `src/renderer/src/lib/scenes.ts` (mover, tirar, adicionar,
arrastar e definir o tom, sempre com `keys` alinhado a `songs`) e a sanitização
`clean()` de `src/main/scenes.ts` (o que pode entrar no `scenes.json`).

Rodar: `source ~/.nvm/nvm.sh && nvm use 24 && node scripts/scenes-tests/run.cjs`
(saída 0 = tudo ok). Não precisa de browser nem do app: é tudo função pura num bundle Node.
