// stub do electron para os testes no Node (só clean() roda; nada toca o disco do app)
module.exports = { app: { getPath: () => '' } }
