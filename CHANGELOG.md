# Histórico de versões

## 0.17.0 — 2026-12-27

- **O app agora aprende com suas correções de partes** (SE4a): cada vez que você move um limite, divide, junta, renomeia ou cria uma parte, o save registra o que mudou em `corrections.json` na pasta da música, e a detecção original do modelo fica guardada em `sections.raw.json`. Nada muda na tela, nada sai da máquina — é o dado que vai mostrar (e alimentar) as melhorias de detecção (SE4c).
- Detalhe do log: salvar de novo sem mudar nada não registra nada; **reanalisar as partes** guarda o novo resultado bruto e recomeça o log (as correções antigas se referiam à detecção antiga). Desfazer/refazer aparece como correção comum.
- Para quem quiser ver o que já foi aprendido: `node scripts/sections-metrics/run.cjs %APPDATA%\Stem-Machine` mostra correções por música, se os limites corrigidos caíram no "1" do compasso e os renomeios mais frequentes (modelo diz X, você usa Y).

## 0.16.0 — 2026-12-27

- **A guia de voz saiu do app** (decisão do dono): a voz que chamava as partes e contava os tempos (Maria / System.Speech) foi removida por completo — o stem "Guia", as falas, o botão e os comandos. Quem não usava ganhou uma faixa a menos na tela; quem usava, é só dizer que eu trago de volta (o histórico guarda tudo).
- O que muda de concreto: o mixer perde a faixa "Guia"; o **PAN L/R** continua igual, agora só com o click no canal L ("Click no L, música no R"); exportar deixa de gerar `guide.wav`.
- Compatibilidade: músicas e mixagens antigas que têm a faixa guia carregam normalmente — a referência antiga é ignorada na carga do mix, nada quebra. Os WAVs da Maria em `%APPDATA%\Stem-Machine\voice` ficam onde estão; pode apagar à mão para liberar espaço.
- Por baixo: `voice.ts`/`guide.ts` apagados; `sectionEntry` (usada pelo salto de parte) foi para `lib/edits.ts`; `StemId` perde `'guide'`; `parseMix` limpa referências antigas.

## 0.15.0 — 2026-12-26

- **Nomes livres no MIDI (SE2):** o painel MIDI ganhou, no grupo "Partes", o campo "Parte personalizada…" — você digita o nome (ex.: "Fingerstyle"), cria a ação "Ir para o próximo: Fingerstyle (personalizada)" e aprende uma tecla para ela, igual às fixas. Digitar um dos 9 nomes conhecidos ("Refrão", "chorus"…) usa a ação fixa.
- O "ir para o próximo" reconhece a parte personalizada pelo nome, com ou sem o prefixo interno e sem diferenciar maiúscula. A ação vale para qualquer música que tenha uma parte com aquele nome.
- Celular: as partes personalizadas já apareciam com o nome limpo desde a 0.14.0 (a página não mudou nada aqui). No setlist não havia parte nenhuma para acertar — o item "setlist" do SE2 não tinha superfície, ficou como está.
- Testes: +13 casos no `scripts/sections-tests/` (comando MIDI, validação do mapa e casamento de nome).

## 0.14.0 — 2026-12-26

- **Parte personalizada (SE1):** as partes do player agora aceitam nome livre e cor. Botão direito numa parte → "Nome personalizado…" → digite (ex.: "Fingerstyle") e escolha uma de 8 cores. Sem cor escolhida, a cor vem do nome (o mesmo nome dá sempre na mesma cor).
- **Criar parte do zero:** botão direito → "Criar parte aqui…" marca o início no ponto atual; um clique na barra marca o fim (os dois grudam no "1" do click; Esc cancela). A parte nova tira o tempo de onde estava — a música continua coberta inteira, sem buraco.
- Digitar um dos 9 nomes conhecidos ("Refrão", "Verso"…) volta para a chave fixa e limpa a cor — o celular e o MIDI continuam reconhecendo essas.
- Por baixo: rótulo personalizado é salvo como `txt:<nome>` (o mesmo padrão dos acordes digitados) e a cor vai no `sections.json`. O celular já mostra o nome sem o prefixo. Testes novos: `scripts/sections-tests/` (21 casos).

## 0.13.0 — 2026-12-26

- **Tom por música dentro do setlist (S5):** cada linha do setlist ganhou botões de Tom −/+. O tom extra vale só naquele setlist e não muda a mixagem da música; a linha mostra "Gm → Am" (tom salvo → tom no setlist). Abrir pelo setlist (Tocar, ◀ ▶, gaveta, avanço automático) aplica o tom do setlist depois de restaurar a mixagem salva — o setlist vence sempre.
- Mexer no Tom dentro do player (PC, celular ou MIDI) com um setlist aberto grava na mixagem como antes e devolve a linha para "usa o tom salvo" — o tom ouvido continua o mesmo. "Redefinir mixagem" zera também o tom extra da linha.
- O pad entre músicas entra no tom do setlist (tom salvo + diferença da linha). A gaveta do setlist no player e o "Próxima:" da barra também mostram o tom do setlist.
- Dados: `Scene.keys` (paralelo a `songs`, salvo em `scenes.json` com validação; setlists antigos continuam válidos). Operações de mover/tirar/arrastar/duplicar mantêm os dois arrays alinhados — testes novos em `scripts/scenes-tests/` (28 casos).
- Infra: o teste de página agora aceita `PUPPETEER_CORE` para trocar o caminho do puppeteer-core (o padrão apontava para uma pasta que não existe mais).

## 0.12.0 — 2026-11-05

- **Metrônomo independente da música:** abrir ou trocar de música não para mais o metrônomo nem muda o BPM dele.
- **Botão "BPM da música":** com uma música com batidas aberta, o metrônomo adota o BPM dela e acompanha mudanças de velocidade. Mexer no BPM ou no TAP desliga o acompanhamento.
- **TAP no celular:** o tempo é medido no próprio celular (sem o atraso da rede) e só o BPM final vai ao PC.
- **Lado do pad e do metrônomo no PAN L/R:** cada um escolhe L, L+R ou R; com o PAN L/R desligado vale o pan de cada um. No celular os sliders de pan ficam desativados enquanto o PAN L/R está ligado.
- Testes novos: `scripts/audio-tests/` (roteamento de canais e lógica do follow/TAP) e casos de servidor para os comandos novos. Limite inferior do teste de envio lento corrigido (era instável).

## 0.11.0 — 2026-11-04

- **Redesign das telas, tema escuro de estúdio (v2):** barra lateral na biblioteca, faixas de 80 px no player, painéis em pílula, fontes Manrope e JetBrains Mono locais, página do celular recolorida.
- **Mixer por faixa no celular:** volume, mudo e solo de cada faixa (metrônomo e guia vão até 200%).
- Junta o redesign e o mixer com os controles rápidos da 0.10.x (metrônomo avulso com TAP, pan do pad e do metrônomo, PAN L/R). Os comandos do celular dos dois lados valem juntos.

## 0.10.2 — 2026-11-01

- Metrônomo agora tem BPM manual (30–300), **TAP tempo** por média dos últimos toques e pan próprio, persistidos entre aberturas.
- Pad agora tem pan próprio, também persistido.
- Os controles estão no PC e no celular, dentro dos painéis de Metrônomo e Pad.
- **PAN L/R** continua sendo um modo de saída prioritário: nele metrônomo/guia vão para L e pad/música para R, ignorando os pans individuais.

## 0.10.1 — 2026-11-01

- Controle remoto ganhou controles rápidos disponíveis sem música aberta: pad, metrônomo avulso e PAN L/R.
- O PC passou a expor os mesmos controles na biblioteca e no player.
- O metrônomo avulso conserva o último BPM conhecido e inicia em 120 BPM.
- Documentação reescrita: apresentação, requisitos, instalação, uso, build, entrega e privacidade.

## 0.10.0 — 2026-10-31

- Adicionar músicas pelo celular: link do YouTube, envio de arquivo, fila, progresso, erro e cancelamento.

## 0.9.0 — 2026-10-31

- Setlists: montagem, cópia, ordenação, gaveta de modo ao vivo e transição com pad.

Versões anteriores estão resumidas no [roadmap](docs/ROADMAP.md).
