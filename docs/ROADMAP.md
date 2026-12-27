# Roadmap do Stem-Machine

Atualizado em **2026-12-27**, versão em desenvolvimento: **0.17.0**.

Esta é a fonte de verdade das pendências de produto. Estimativas são apenas referência: P (pequeno), M (médio) e G (grande).

## Entregue

- Separação local de stems, busca/links do YouTube e importação de áudio.
- Player com mixagem por faixa, EQ, pan, solo, mute, velocidade, transposição e exportação WAV/AAC.
- Batidas, click sincronizado, loop A–B, seções, acordes e guia de voz Maria.
- Pad sintetizado/importado, saída PAN L/R e mixagem persistida por música.
- Cenas/setlists, próxima música com tom/BPM e pad de transição.
- Controle MIDI com aprendizagem de teclas.
- Controle pelo celular com PIN na rede local, partes, transporte, tom, BPM, pad, metrônomo, PAN L/R, cenas e biblioteca.
- Setlist no celular: abrir cena, listar músicas e pular diretamente para uma faixa (**S4 concluído**).
- Adicionar músicas pelo celular: YouTube, upload de áudio até 500 MB, fila, progresso, erro e cancelamento.
- Redesign das telas, tema escuro de estúdio (v2), e mixer por faixa no celular (volume, mudo e solo).
- Controles rápidos no PC e no celular mesmo sem música aberta: metrônomo avulso com BPM manual, TAP tempo e pan; pad com pan; e PAN L/R.
- Metrônomo e pad independentes da música, TAP medido no celular, botão "BPM da música" (acompanha a velocidade) e lado L / L+R / R de cada um no PAN L/R, no PC e no celular.
- Tom específico por música dentro de um setlist, sem mudar a mixagem da biblioteca (**S5 concluído**, 0.13.0).
- Parte personalizada: nome livre com cor na barra de seções, criar do zero marcando início e fim (**SE1 concluído**, 0.14.0).
- Nomes livres no MIDI: "Ir para o próximo: <personalizada>" com tecla aprendível (**SE2 concluído**, 0.15.0; no celular já vinha da 0.14.0; no setlist não há partes).

## Prioridade atual

| Item | Esforço | Estado |
|---|---:|---|
| SE4c — melhorar a detecção com os dados do log | G | aguarda acumular correções reais |

## Seções e detecção

| Item | Esforço | Estado |
|---|---:|---|
| SE4a — log de correções (`corrections.json` + `sections.raw.json`) | M | **concluído**, 0.17.0 |
| SE4b — métricas do log (`scripts/sections-metrics/`) | S | **concluído**, 0.17.0 |
| ~~Guia com a sua voz~~ | — | **cancelado** (a guia de voz foi removida, 0.16.0) |
| ~~SE3 — Guia de voz para partes personalizadas~~ | — | **cancelado** (dependia da guia, removida em 0.16.0) |

## Depois

| Item | Esforço |
|---|---:|
| Cifra colada que transpõe com a música | P–M |
| Arranjos: reordenar, repetir, cortar partes e salvar versões | G |
| Preferências aprendidas | M |
| Filtros e gênero na biblioteca | P |
| Letra | G |
| Pacote para amigo: Windows + NVIDIA | M |
| Áudio para MIDI | G |
| Saídas separadas por faixa (ASIO; possivelmente fora de escopo) | G |
| App iOS nativo, somente se o controle pelo navegador não bastar | G |

## Validação em campo pendente

- Testar download real de link do YouTube pelo celular.
- Testar envio de arquivo pelo Safari no iPhone/iPad.
- Testar controle MIDI com um controlador físico.
- Validar acordes, troca de partes, cenas e PAN L/R em ensaio ou culto com áudio real.

## Decisões já tomadas

- Não perseguir 12 stems: não há modelo aberto confiável para as separações desejadas.
- Não usar GPU em nuvem: a execução local atende sem custo recorrente.
- **A guia de voz foi removida do app (2026-12-27, 0.16.0)**: o dono decidiu tirar a funcionalidade inteira (Maria + projeto de gravar a própria voz). Cancela "Guia com a sua voz" e SE3. O PAN L/R continua: click no L, música no R.
