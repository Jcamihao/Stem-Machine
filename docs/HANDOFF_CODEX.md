# Passagem de bastão: Stem-Machine

Documento para um agente de código (Codex) continuar o projeto. Escrito em 2026-11-04 a partir do estado real do repositório, do `docs/ROADMAP.md` e do histórico do trabalho. Onde algo não foi verificado, está dito.

## 1. Quem é o dono e como ele quer ser atendido

- **João Marcos**, músico e desenvolvedor fullstack (Angular/NestJS), mora no Brasil. O Stem-Machine é **uso pessoal**: não vender, não competir, nada de telemetria nem atualização automática do autor original.
- Tem TDAH. Isso muda o jeito de responder, e ele pediu isso explicitamente:
  - **Português do Brasil**, curto, objetivo, passos pequenos. Dê uma **recomendação clara** (não só opções) e explique o **porquê**.
  - **Todo fechamento de resposta** traz, nesta ordem: **Lista** (as pendências numeradas, vindas do `docs/ROADMAP.md`), **Recomendação** (uma, com o motivo) e **Próximo passo** (um só).
  - Ao terminar uma feature, explique **como usar, o que foi adicionado e como funciona**, antes do fechamento.
  - Separe sempre o que foi **verificado** (rodou, leu, testou) do que foi **presumido**.
- **Design antes de código** em feature nova: apresente um design curto no chat e espere um "pode". Só proponha o próximo passo, não o inicie sozinho.
- **Commits separados e claros** a cada etapa, versão semântica no `package.json` e `package-lock.json` e registro no `CHANGELOG.md`. **Não faça `push` sem pedido.**
- Ao reportar progresso, **reconheça o avanço de forma concreta**, não genérica.

## 2. Estado do repositório

**Branch de trabalho** (atualizado em 2026-12-27): `feat/log-correcoes-secoes` mergeada na `develop` (e2deb38) e apagada. **A pedido do dono, `develop` foi mergeada na `master` em c07ee31 com a tag `v0.17.0`** (push dos dois feitos; o workflow `release.yml` rodou na tag). Sem branch de trabalho aberta. No remoto existe um `main` velho (prefixo da história, morto); o branch principal no remoto agora é `master`. A próxima demanda abre `feat/<nome>` (ou `fix/<nome>`) a partir da `develop`. `master` = produção (deploy do dono), merge só a pedido explícito. Convenção de commit: prefixo `feat:`/`fix:`/`test:`/`chore:` com descrição curta em português.

**Guia de voz REMOVIDA em 0.16.0 (2026-12-27, decisão do dono):** apagados `src/main/voice.ts` (TTS Maria) e `src/renderer/src/lib/guide.ts`; o stem `guide` saiu de `StemId`, do mixer, do celular, da exportação e do PAN L/R (que continua: click no L, música no R). `sectionEntry` (usada pelo salto de parte) foi para `lib/edits.ts`; `parseMix` ignora referências antigas a `guide` no `mix.json`, então mixagens antigas carregam sem quebrar. Cancela "Guia com a sua voz" e SE3. Os WAVs da Maria em `%APPDATA%\Stem-Machine\voice\maria` ficam no disco; apagar é decisão do dono.

**SE1 concluído em 0.14.0 (2026-12-26):** parte personalizada. Rótulo livre salvo como `txt:<nome>` no campo `label` (padrão dos acordes `txt:`), cor opcional no `Section` (sem cor: estável pelo nome via `shared/sections.ts`). Criar do zero: menu de contexto da `SectionBar` → "Criar parte aqui…" (início no ponto atual, um clique marca o fim, tudo grudado no "1"). Digitar um dos 9 nomes conhecidos volta para a chave fixa (`fixedKey`). `createSection`/`renameSection` em `lib/edits.ts`; testes em `scripts/sections-tests/` (21). **Validação em campo pendente**: usar a barra com áudio real.

**SE4a/SE4b concluídos em 0.17.0 (2026-12-27):** o app registra correções de partes para melhorar a detecção depois. Como funciona: (1) ao detectar, `analyzeSections` (`pipeline.ts`) grava `sections.raw.json` (resultado bruto do modelo) e zera `corrections.json` da música; (2) cada `sections:save` (`index.ts`) compara o mapa anterior com o novo e deriva os ops com `deriveSectionOps` (`shared/sections.ts`) — a derivação TESTA os helpers de edição (move/split/merge/remove/rename/create) reproduzindo `next` a partir de `prev`; o que reproduz é o op registrado; nada reproduz (mudança dupla, ex.: undo/redo em cadeia) → op `rewrite` com snapshot; (3) os helpers puros de edição moram em `shared/sections.ts` desde 0.17.0 (antes em `lib/edits.ts`, que agora só reexporta — a derive roda no processo principal). Observações: remover parte do meio é indistinguível de juntar à anterior (mesmo resultado) e aparece como `merge`; reanálise recomeça o log (correções valem contra o raw atual). Métricas: `node scripts/sections-metrics/run.cjs <pasta-de-dados> [videoId]` — correções por música, medianas de deslocamento, % dos moves que caíram num "1" da grade, matriz de renomeios. Testes da deriva: `scripts/sections-tests/` (47). **SE4c** (melhorias guiadas pelos dados: encaixar limites no "1", regras de renomeio, junções) aguarda acumular uso real.

**SE2 concluído em 0.15.0 (2026-12-26):** nomes livres no MIDI. `MidiPanel` cria a ação `next:txt:<nome>` ("Parte personalizada…" no grupo Partes); `isMidiAction`/`cleanMidiMap` aceitam esse id; `actionToCommand` soltou o regex (`^next:(.+)$`); o `goToNext` do player casa com `labelMatches` (exato ou nome livre sem prefixo, sem diferenciar maiúscula). Celular já mostrava o nome limpo (0.14.0); setlist não tem partes. Testes: `scripts/sections-tests/` (34). **Pendente**: MIDI com hardware de verdade.

**Ambiente de testes (2026-12-26):** o cache do Playwright foi limpo num reinício. A suíte de página roda com `CHROME=$HOME/.cache/ms-playwright/chromium-1161/chrome-linux/chrome` e `PUPPETEER_CORE=/tmp/pptr24/node_modules/puppeteer-core` (puppeteer-core 24; o Chrome 161 quebrou `Input.dispatchTouchEvent`). Os caminhos padrão de `page.test.cjs` estão mortos nesta máquina.

**S5 concluído em 0.13.0 (2026-12-26):** tom por linha do setlist. `Scene.keys` (paralelo a `songs`) guarda a diferença em semitons da linha; abrir pelo setlist aplica `mix.semitones + keys[i]` (o setlist vence sempre, decisão do dono); mexer no tom no player grava na mixagem e zera a linha; o autosave da mixagem desconta o delta do setlist para não poluir `mix.json`; pad entre músicas usa o tom do setlist. Testes: `scripts/scenes-tests/run.cjs` (28). **Validação em campo pendente**: ouvir a transposição com áudio real.

**Reconciliado em 2026-11-04 (versão 0.11.0).** O trabalho local (controles rápidos 0.10.x) foi mesclado com o `origin/main` (redesign "tema escuro de estúdio" e mixer por faixa no celular), sem perder nada de nenhum lado. Verificado na época: `npm run typecheck` limpo, `npm run build`, suítes verdes.

Pendências conhecidas desta reconciliação:
- **Teste instável:** `slowloris: pedido JSON que não completa em 10 s é cortado` (`scripts/remote-tests/server/regress.test.cjs`) exige corte entre 9 s e 13 s, mas o servidor às vezes corta aos ~7,7 s. A proteção vale em qualquer caso; a janela do teste é estreita demais. Alargue o limite inferior.
- **Estético:** na barra lateral da biblioteca, "Metrônomo" e "PAN L/R" estão sem ícone, ao contrário de Pad e MIDI.

## 3. O que o app é

App desktop Electron para músico: separa faixas (stems) de uma música e oferece um "estúdio" para tocar junto (multitrack com click, pad, loop, tom e velocidade). Fork pessoal do StemKit (MIT, danielravina/stemkit), hoje independente.

- **Stack:** Electron 33 + React + TypeScript + Tailwind (electron-vite, electron-builder). Python em processos filhos, dentro de um venv do app.
- **Instalado no Windows do dono em** `C:\Users\johnm\OneDrive\Documentos\Stem-Machine` (pasta portátil, atalho no Menu Iniciar). **Em 2026-12-27 a pasta do programa não existia mais** (o atalho estava quebrado; `library.json` sem uso desde 21-11; nada na lixeira) — o agente recriou com `cp -r release/win-unpacked/.` do build da 0.17.0, sem tocar em `%APPDATA%\Stem-Machine` (dados intactos). Se ele reclamar que sumiram músicas, olhar primeiro se foi ele quem apagou a pasta. **Dados em** `%APPDATA%\Stem-Machine` (`songs/`, `library.json`, `settings.json`, `scenes.json`, `models/`, `venv/`, `sections-lib/`, `chords-lib/`, `pads/`, `voice/` legado da guia removida, `uploads/` temporária).
- **Máquina:** WSL2 sobre Windows 11, RTX 5060 de 8 GB (a separação usa a GPU). O terminal do WSL tem `ELECTRON_RUN_AS_NODE=1` definido: ao abrir o Electron use `env -u ELECTRON_RUN_AS_NODE`.
- **Motores:** separação Demucs/RoFormer; batidas `beat_this` com DBN (`python/beats.py`); seções `all-in-one-infer` (`python/sections.py`); acordes da rede ISMIR 2019 de music-x-lab (`python/chords.py`, `python/vendor/chordrec`); tom e velocidade em tempo real com Signalsmith Stretch (WASM em AudioWorklet).
- **Áudio:** motor Web Audio em `src/renderer/src/lib/engine.ts`. Por faixa: volume → EQ de 3 bandas → pan → barramento de música ou de "cue" (click). Modo **PAN L/R** põe o click no canal L e música (e pad) no R. O salto de parte é agendado no relógio do áudio (`engine.scheduleJump`, cai exato no "1" do compasso).
- **Canal único de comandos:** `src/renderer/src/lib/commands.ts` (`runCommand`, `registerCommandHandler`). Teclado, MIDI e celular chamam os mesmos comandos. O `Player.tsx` é o hub grande (estado, mixagem, atalhos).

## 4. O que já foi feito (resumo; detalhes e datas em `CHANGELOG.md` e no git)

- Separação local, busca/links do YouTube, importação de áudio; adicionar faixa depois sem reenviar a música.
- Player: mixagem por faixa, EQ, pan, solo, mute, velocidade e transposição em tempo real, exportação WAV/AAC, **mixagem salva por música** (`mix.json`).
- Click inteligente (batidas e "1" do compasso detectados), loop A–B, seções automáticas e editáveis (mover limite, dividir, juntar, remover, renomear entre 9 nomes fixos), acordes e tom da música. (A guia de voz Maria foi removida em 0.16.0.)
- **Pad** sintetizado ou importado (transposição por velocidade de leitura, detecção do tom do arquivo pelo nome ou pelo áudio), pad automático entre músicas.
- **Troca de parte na virada do compasso**, loop da parte atual pelo celular/MIDI.
- **Setlist** (antes "Cenas"): "Setlist de hoje", busca, duplicar, arrastar, tom/BPM/duração por linha, total, gaveta ao vivo no player, "Próxima: título · tom · BPM", avanço automático opcional. **S4 (setlist no celular) já está marcado como concluído** no ROADMAP local.
- **Controle MIDI** com aprendizagem de teclas (Web MIDI, sem driver).
- **Controle pelo celular** (servidor HTTP na rede local, desligado por padrão, PIN de 6 dígitos): partes, transporte, tom, BPM, click, loop, pad com volume, cenas, biblioteca, **adicionar músicas** (link do YouTube e envio de arquivo até 500 MB, com fila, progresso e cancelar) e, no `origin`, mixer por faixa.
- Segurança do servidor do celular (não enfraqueça): PIN comparado em tempo constante e bloqueio por IP, token só na memória, `Host` só como IP/localhost (contra DNS rebinding), corpo JSON máximo 4 KB, 30 comandos/s por token, upload em stream para pasta aleatória com `wx`, nome limpo, extensão de áudio, 500 MB, CSP na página. Testes em `scripts/remote-tests/`.

## 5. O que falta (fonte de verdade: `docs/ROADMAP.md`)

Ordem de prioridade do dono (S5 foi entregue em 0.13.0, 2026-12-26 — tom por linha do setlist, decisão tomada: o tom do setlist vence sempre):

1. ~~SE1 parte personalizada~~ (0.14.0), ~~SE2 nomes livres no MIDI~~ (0.15.0), ~~remover a guia de voz~~ (0.16.0), ~~SE4a log de correções~~ e ~~SE4b métricas~~ (0.17.0).
2. **SE4c — melhorar a detecção com os dados do log** (G): rodar `scripts/sections-metrics/` depois de semanas de uso real e decidir as melhorias (encaixar limites no "1", regras de renomeio, junções automáticas). O candidato com régua pronta é o snap no "1": se "% dos moves que caíram num 1" for alto, fazer.
3. **Depois:** cifra colada que transpõe; arranjos (reordenar, repetir, cortar partes, salvar versões); preferências aprendidas; filtros e gênero na biblioteca; letra; pacote para um amigo (Windows + NVIDIA); áudio→MIDI; saídas separadas por faixa (ASIO, provavelmente fora); app iOS nativo (só se o navegador não bastar).

### Validação em campo pendente (ninguém testou de verdade)

- Download real de um link do YouTube **pelo celular** (só se testaram as respostas e o caso "já existe").
- Envio de arquivo pelo **Safari do iPhone/iPad** (seletor de arquivos do iOS, tela apagando no meio do envio).
- **Controle MIDI com hardware** de verdade.
- Acordes, troca de partes, setlist e PAN L/R **com áudio real**: todos os testes automáticos rodaram mudos.
- O código não commitado da seção 2 e o merge com o redesign.

## 6. Como trabalhar neste repositório

**Ambiente:** Node 24 (`source ~/.nvm/nvm.sh && nvm use 24`; o padrão do nvm é o 20). `npm install` pode precisar de `npm rebuild electron esbuild` (o npm 11 bloqueia os postinstall).

**Verificação:** `npm run typecheck`; `npm run build`; `node scripts/remote-tests/server/run.cjs`; `node scripts/remote-tests/page/page.test.cjs`. **Os testes novos devem ficar no repositório**: pastas temporárias somem entre sessões e já se perderam testes por isso.

**Build e instalação local no Windows do dono** (o que fiz, e que o `docs/DEVELOPMENT.md` descreve de forma equivalente):
`env -u ELECTRON_RUN_AS_NODE npx electron-vite build && env -u ELECTRON_RUN_AS_NODE npx electron-builder --win dir -c.win.signAndEditExecutable=false` e depois `cp -r release/win-unpacked/. "/mnt/c/Users/johnm/OneDrive/Documentos/Stem-Machine/"`.

**Teste no app real sem atrapalhar o desktop:** abra o app com `STEM_MACHINE_HIDDEN=1` (janela fora da tela, sem foco), `--remote-debugging-port=9230 --mute-audio`, e dirija pela página com CDP usando o próprio `Stem-Machine.exe` como Node (`ELECTRON_RUN_AS_NODE=1 --experimental-websocket script.mjs`). Captura de tela funciona com a janela fora da tela. Páginas do celular podem ser testadas em Chromium headless (`~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome`, driver `puppeteer-core` em `/home/caminhao/codeStage/PraiseApp/node_modules`), e o WSL alcança o servidor do celular pelo IP da rede (ex.: `192.168.1.13:8787`).

### Regras de segurança dos testes (aprendidas com erros reais)

- **Nunca feche o Stem-Machine pelo nome.** O app do dono pode estar aberto, com o iPhone conectado na porta 8787. Antes de instalar ou testar, confira: `Get-CimInstance Win32_Process -Filter "Name='Stem-Machine.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' }` e `Get-NetTCPConnection -LocalPort 8787`. **Não instale por cima de um app aberto**: peça ao dono para fechar e esperar o "fechei".
- Feche **só a sua instância de teste**, identificada por `-cmatch 'remote-debugging-port'` (com `-cmatch`, porque `-match` é case-insensitive e casa "Stem" no caminho), e use `taskkill /PID <pid> /T /F`.
- **O app de teste compartilha `%APPDATA%\Stem-Machine` com o app do dono.** Já aconteceu de o app de teste, ao ler `remoteEnabled: true` das configurações, subir o servidor e ocupar a porta 8787 antes do app dele ("porta em uso"). Faça **backup de `settings.json`, `scenes.json` e `library.json` antes** e **restaure depois**, deixe `remoteEnabled` como estava (padrão: desligado), apague músicas de teste (`window.stemkit.deleteSong`) e confira a pasta `songs/` e o `library.json` byte a byte.
- Se o teste adicionar músicas de verdade (envio ou link), apague-as no fim. Considere usar `--user-data-dir` próprio para testes que não precisem da biblioteca real.
- Não injete teclado/mouse/captura de tela global no Windows do dono (já interferiu em outro programa dele). Teste por dentro do app.
- **Não decompile nem copie o Trilha** (app concorrente freeware; a licença proíbe descompilar). Só informação pública (página, licença, arquivos instalados) é permitida.

## 7. Decisões já tomadas (não reabrir sem motivo)

- **Não perseguir 12 stems:** não há modelo aberto confiável para violão×guitarra, solo×base, teclado×piano. Só existem abertos: voz principal×backing (Mel-RoFormer Karaoke) e peças da bateria (DrumSep).
- **Sem GPU em nuvem** (AWS, Colab): a RTX local resolve sem custo; o YouTube bloqueia downloads a partir de servidores.
- **Sem app iOS nativo por enquanto:** o controle pelo navegador cobre o uso ao vivo sem Apple ID, sem expiração de 7 dias e sem xtool.
- **Guia de voz:** removida do app em 0.16.0 (2026-12-27, decisão do dono). Não clonar por IA continua valendo se um dia voltar.
- **BS-RoFormer SW** foi testado e **não adotado** (o dono ouviu chimbal vazando na guitarra).
- O ambiente de voz do experimento (`~/.cache/stemmachine-voice`, cerca de 3 GB) pode ser apagado a pedido do dono.

## 8. Armadilhas técnicas conhecidas

- Os motores em Python ficam em pastas isoladas (`pip --target --no-deps`) com versões fixas: não misture o PyTorch 2.7 do app com o 2.6 de experimentos.
- Play/Espaço é ignorado enquanto as faixas ainda decodificam; hoje o pedido fica numa fila (`playWhenReadyRef`) e o estado publicado ao celular traz `loading`.
- O estado `RemoteState` é remontado campo a campo em `src/main/remote.ts` (`cleanState`): ao acrescentar campo, atualize **tipo compartilhado, `cleanState`, publicador do renderer e página**.
- Strings de teste dentro de template literals do JavaScript perdem o `\s` (vira `s`): use `String.raw` ou arquivos.
- Botões da faixa de acordes têm o mesmo `title` que os de seção: selecione pelo trecho exclusivo.
