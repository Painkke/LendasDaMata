# Contexto do projeto (para começar uma conversa nova)

Leia este arquivo antes de mexer no jogo. Ele resume o que existe, onde fica cada coisa e como o Rafael gosta de trabalhar.

## O jogo

**Lendas da Mata**: survivors-like em pixel art sobre o folclore amazônico, feito em Phaser 3 (CDN 3.80.1, `pixelArt: true`). Autor: Rafael (Macapá/AP), em pt-BR. O projeto é por diversão, sem foco em renda.

- 2 fases: **Beira do Rio** (Matinta 2:00, pororoca 4:00, Boitatá 5:30) e **Mata Fechada** (estouro de queixadas 2:00, Matinta 2:45, neblina 4:00, Mapinguari 5:30).
- 2 heroínas: Pescadora e Dançarina de carimbó (300 moedas, arma exclusiva Saia de carimbó).
- 11 armas (10 comuns + Saia), 8 bênçãos, armas lendárias (arma no nível 6 + bênção certa).
- Título com botão da noite escolhida → mapa da região → cartão da fase (dificuldade Tranquila/Normal/Brava, heroína, Jogar).
- Vila Ribeirinha com 4 barracas: melhorias, roupas, amuletos, feitiços (botão redondo, E ou Espaço).
- 14 conquistas, modo sem fim depois de vencer, dicas na primeira noite, código "Passar progresso" (LM1-...).
- Música por fase no `src/audio.js` (tudo gerado em código).

## Onde o jogo está publicado

| Onde | Link | Como atualizar |
|---|---|---|
| itch.io | https://lendas-da-mata.itch.io/lendas-da-mata | Automático: a cada push no main que mexa em `src/`, `assets/`, `index.html` ou `build.mjs`, o GitHub Actions (`.github/workflows/itch.yml`) monta, testa e envia com o butler para o canal `html` (segredo `BUTLER_API_KEY` no repositório). Status: In development |
| App (GitHub Pages) | https://painkke.github.io/LendasDaMata/ | `node tools/montar-app.mjs` gera `docs/`; commit e push na `main` |
| Link do Claude (artefato público) | https://claude.ai/artifact/8NzaiZV3jyzYcPQ3KmWUDm | publicar `dist/index.html` no artefato (slug 3bc21356-883c-4df4-8769-414e21c66638, é público: shared_live "public") |

Cada lugar guarda o progresso separado (localStorage). O código de progresso leva moedas e compras de um para o outro.

## Arquivos

- `src/logic.js`: regras puras (CFG, WEAPONS, ENEMIES, VILA, EQUIPS, FEITICOS, DIFICULDADES, FASES, HEROIS, createGame, update).
- `src/game.js`: tela e menus (Phaser): título, mapa, cartão, Vila, barracas, conquistas, HUD, efeitos.
- `src/audio.js`: sons e música. `src/sheets.js`: folhas de sprite. `src/decor.js`: enfeites recortados.
- `assets/`: artes do SpriteCook. `spritecook-assets.json`: ids das artes.
- `node build.mjs` → `dist/index.html` (arquivo único, imagens embutidas, ~2 MB).
- Testes: `test/mock-run.js` (Phaser falso, roda telas em 6 tamanhos, Vila, conquistas, modo sem fim), `test/estoque.js`, `test/armas.js`, `test/chefe.js`, `test/chefe2.js`, `test/sim-esperto.js` (robô; ruim para medir equilíbrio). Rodar os três primeiros antes de publicar.
- `divulgacao/`: capa do itch.io (630x500), banner (960x280), imagem larga para posts (1200x675), 7 telas (1600x900) e 24 s de cada música em mp3.
- Ferramentas extras em `tools/`: `medir-armas.js` (força de cada arma sozinha), `medir-chefe.js` (tempo para derrubar o Mapinguari), `gravar-musicas.js` (grava as músicas em WAV) e `montar-teste.mjs` (página de teste com moedas e o jogo numa caixa de celular).
- Gancho de teste no jogo publicado: `window.postMessage({lmTeste:{vida, ima, armas, passivas, ir, seg, escolha, chefeVida}})` monta uma cena (útil para tirar prints de divulgação).

## Como o Rafael gosta de trabalhar

- Dar **opções antes de programar** coisa nova; ajuste pedido direto pode fazer.
- Prioridade: desempenho (FPS no celular). Celular em pé é o principal; também funciona deitado e no PC.
- Dificuldade: "noite difícil, mas vencível com boas escolhas", nada de souls-like.
- Som do jogo **mudo** nos testes no computador dele. Nunca mexer em senhas dele.
- Avisar quando um plugin ajudaria.
- Para gastar menos: conversas curtas por etapa, ajustes mandados em lista, prints dele em vez de muitas capturas pelo navegador.

## Pendências

Feito em 09/12/2026: Luz de Jaci com área menor (28 +8, nível 6 = 36; Lua Cheia mantida em 64, de propósito, para valer a pena chegar na lendária) e aviso de conquista na tela de fim aparecendo abaixo dos botões. Rafael ainda vai testar a Jaci.


1. **Divulgação**: Rafael vai gravar gameplay no celular; montar vídeo curto (20 a 30 s) e posts no X com o link do itch.io. Os arquivos já prontos estão em `divulgacao/`.
2. **Página do itch.io**: falta aplicar as cores do tema (BG #0b100c, BG2 #16201a, Text #e8e0c8, Link #ffd84a, Button #c8701a) e o banner no Edit theme da página do jogo.
3. **Fase 3**: chefe escolhido pela enquete de 23/12 (Curupira, Anhangá ou Boto); conceitos do Muse em `referencias/chefes/`. Créditos do SpriteCook avulsos (682 em 21/12, divididos com outro projeto): mostrar o custo antes de gerar.

## Publicar uma versão nova (resumo)

1. Editar em `src/`, rodar `node build.mjs` e os testes.
2. Publicar `dist/index.html` no artefato público.
3. `node tools/montar-app.mjs`, commit (autor "Claude", noreply@anthropic.com) e push.
4. O itch.io atualiza sozinho pelo GitHub Actions; conferir em github.com/Painkke/LendasDaMata/actions.
