# Testes de SE1 (parte personalizada)

Checam as funções puras usadas pela barra de seções: `createSection` (criar parte do
zero marcando início e fim, sem buraco nem sobreposição), `renameSection` com cor e os
helpers de `src/shared/sections.ts` (rótulo `txt:<nome>`, cor estável pelo nome).

Rodar: `source ~/.nvm/nvm.sh && nvm use 24 && node scripts/sections-tests/run.cjs`
(saída 0 = tudo ok). Não precisa de browser nem do app.
