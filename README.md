# Lendas da Mata

Survivors-like de folclore amazônico, feito em Phaser 3. Tem duas fases (**Beira do Rio** e **Mata Fechada**) e duas heroínas (**Pescadora** e **Dançarina de carimbó**), em versão de protótipo.

**Jogue:** [página no itch.io](https://lendas-da-mata.itch.io/lendas-da-mata) · [app (GitHub Pages)](https://painkke.github.io/LendasDaMata/)

## O que já tem

- A Pescadora anda (WASD ou setas no PC; no celular é só arrastar o dedo) e as armas atacam sozinhas.
- 10 armas com 6 níveis cada (a Pescadora carrega até 6 de uma vez): arpão, rede de pesca, terçado, reza da benzedeira, fogo de lamparina, espírito do boto, zarabatana, choque do poraquê, luz de Jaci e sopro do Curupira.
- 8 bênçãos: Coração da mata, Pés de vento, Ímã do rio, Força do açaí, Ritmo do carimbó, Cuia grande, Escama de pirarucu e Sorte do muiraquitã.
- **Armas lendárias:** com a arma no nível 6 e a bênção certa, aparece um 4º cartão dourado que evolui a arma (por exemplo, Rede de pesca + Cuia grande = Rede de Arrasto). As combinações ficam em `evo` dentro de `WEAPONS`, no `src/logic.js`.
- Monstros: visagem, porco-do-mato assombrado (dá investidas), morcegos em bando e cobra do igapó.
- **2:00, Matinta Perera:** some e reaparece perto da Pescadora, e o assobio dela deixa os monstros mais rápidos. Se você derrotar a Matinta, ganha um baú com +2 níveis. Se não, ela vai embora depois de 75 s.
- **4:00, Pororoca:** a maré entra pelo rio, alaga metade do mapa e deixa todo mundo lento na água (só os monstros voadores escapam).
- **5:30, Boitatá:** a cobra de fogo cospe bolas de fogo. Com metade da vida ele fica furioso: corre mais e solta chuva de fogo (os círculos laranja avisam onde cai). Apagar o Boitatá é a vitória.
- **Poderes dos monstros:** a visagem some e reaparece mais perto; o porco cava o chão antes de investir (a linha vermelha mostra a direção); o morcego dá rasantes; a cobra cospe veneno que vira poça; a Matinta chama morcegos.
- **Assombrados:** a partir de 1:40 alguns monstros vêm maiores, com brilho roxo e barra de vida. Soltam muitas almas e, de vez em quando, um tacacá (chances em `TACACA_ELITE` e `TACACA_COMUM`).
- **Dificuldade:** a vida dos monstros cresce com o tempo e com o nível da Pescadora. Todos os números ficam no topo do `src/logic.js` (`CFG`), com `PODERES` para ligar ou desligar o poder de cada monstro.

## Fase 2: Mata Fechada

- Abre depois de vencer a Beira do Rio (ou juntando 300 moedas, ou com 4 melhorias compradas na Vila).
- Não tem rio: a mata é mais escura e cheia de sapopemas, troncos e cupinzeiros.
- Monstros novos: **macaco assombrado** (vem em bando, guarda distância e joga castanhas) e **onça-espírito** (a linha vermelha avisa o bote; a assombrada dá dois botes seguidos). Visagens, morcegos e porcos também aparecem.
- **2:00, estouro de queixadas:** dois paredões de porcos atravessam a tela (um de cada lado). As setas vermelhas mostram de onde vêm; cada paredão tem duas brechas.
- **4:00, neblina:** a luz encolhe e os monstros surgem mais perto, até 5:00.
- **5:30, Mapinguari:** anda devagar e alterna três golpes, sempre com aviso: **pisão** (uma onda de terra sai dele; o círculo laranja mostra até onde vai), **rugido** (a heroína fica lenta e os monstros correm mais) e **tronco** (as linhas vermelhas mostram por onde rola). Com metade da vida fica furioso: mais rápido, dois pisões, três troncos e chama macacos.
- Números no topo do `src/logic.js` (`CFG`): `FASE2_VIDA`, `FASE2_MONSTROS`, `ESTOURO_T`, `NEBLINA_*`, `MAPINGUARI_T`, `MAPINGUARI_VIDA`.

## Escolher a noite: mapa e cartão

- No título, o botão grande mostra a noite escolhida (fase e heroína). Tocar nele abre o **mapa da região**, com a trilha pontilhada e uma parada por fase (a parada "Em breve" guarda lugar para as próximas).
- Tocar numa parada abre o **cartão da fase**: a paisagem com os monstros, os eventos da noite com os horários, a escolha da heroína e o botão **Jogar**.
- **Dificuldade da noite**, escolhida no cartão: *Tranquila* (monstros com 25% menos vida, 15% menos monstros, paga 0,75x moedas), *Normal* e *Brava* (35% mais vida, 25% mais monstros, chefes 12% mais rápidos, paga 1,5x moedas). Vencer na Brava ganha uma segunda estrela no mapa. Os números ficam em `DIFICULDADES`, no `src/logic.js`.
- As telas se ajeitam sozinhas ao celular em pé, ao celular deitado e ao PC. O mapa é a arte `assets/mapa.png` (do SpriteCook); a posição de cada parada fica em `paradas`, dentro de `makeMapa()` no `src/game.js`.

## Conquistas, modo sem fim e primeira noite

- **Conquistas** (botão no título): 14 metas, como vencer na Brava, derrotar a Matinta em até 30 s ou ter duas armas lendárias. Cada uma paga moedas uma vez só e aparece um aviso na hora. A lista fica em `CONQUISTAS`, no `src/game.js`.
- **Modo sem fim**: depois de vencer, o botão "Continuar na mata" segue a noite, cada vez mais pesada, e a Matinta volta a cada 75 s. O jogo guarda o recorde de cada fase.
- **Primeira noite guiada**: quem nunca jogou vê dicas curtas na hora certa (andar, almas, feitiço, armas lendárias, avisos).
- **Música**: a Beira do Rio toca carimbó; a Mata Fechada tem música própria, mais lenta e misteriosa; nas lutas de chefe o baixo acelera.

## Heroínas

- **Pescadora:** 100 de vida, começa com o arpão.
- **Dançarina de carimbó:** comprada na Vila por 300 moedas. 80 de vida, anda 12% mais rápido e começa com a **saia de carimbó**: cada giro solta uma onda colorida que machuca e empurra. Com a bênção *Ritmo do carimbó* vira a **Roda de Carimbó** (três giros, maiores, que deixam os monstros tontos).
- A heroína escolhida e a fase ficam salvas no navegador (`lm_escolha`). Dados de cada heroína em `HEROIS`, no `src/logic.js`.

## Como rodar no PC

O jogo precisa de um servidor local, porque o navegador bloqueia arquivos abertos direto:

```
npx serve .
```

Depois abra o endereço que aparecer (normalmente http://localhost:3000). Outra opção é a extensão **Live Server** do VS Code.

## Pastas

| Arquivo | O que é |
|---|---|
| `index.html` | Página do jogo |
| `src/logic.js` | Regras: armas, monstros, chefes, pororoca, níveis. **O balanceamento fica no topo (CFG, ENEMIES, WEAPONS).** |
| `src/game.js` | Parte visual em Phaser: câmera, controles, tela, menus |
| `src/art.js` | Artes provisórias em pixel art, desenhadas no código |
| `test/sim.js` | Joga a fase com um robô para testar o equilíbrio: `node test/sim.js 6` |
| `test/armas.js` | Testa todas as armas e evoluções: `node test/armas.js` |
| `test/mock-run.js` | Roda a parte visual com um Phaser falso para achar erros: `node test/mock-run.js` |
| `test/estoque.js` | Confere se os sprites são reaproveitados e se os efeitos respeitam o limite: `node test/estoque.js` |
| `tools/receber-por-tela.py` | Lê um arquivo que veio desenhado como quadradinhos coloridos numa captura de tela (foi assim que as artes dos efeitos chegaram sem precisar do PC) |
| `test/chefe2.js` | Quanto tempo o Mapinguari dura contra uma montagem forte: `node test/chefe2.js 26` |
| `tools/otimizar-png.py` | Deixa os PNGs menores sem mudar nenhum pixel |
| `tools/montar-app.mjs` | Monta a pasta `docs/` (site que vira app no celular) a partir do `dist/index.html` |
| `build.mjs` | Junta tudo em `dist/index.html`, um arquivo só: `node build.mjs` |

## Artes do SpriteCook

Todas as artes já estão na pasta `assets/` e o jogo usa todas elas.

- `src/sheets.js` diz como cada arte é usada: tamanho de cada quadro das animações, velocidade e escala no jogo. Para deixar um monstro maior ou menor, mude o `scale` dele.
- `assets/decor_chao.png` e `assets/decor_rio.png` são folhas de enfeites do mapa. Para recortar de novo depois de trocar uma delas: `node tools/recortar-enfeites.js` (gera `assets/decor/` e `src/decor.js`).
- `spritecook-assets.json` guarda o código (asset_id) de cada arte no SpriteCook, para gerar variações no mesmo estilo.
- `LM_UI_PAINEL` (no fim do `src/sheets.js`) ajusta a moldura de madeira dos cartões.
- **Efeitos animados:** `fx_abate` (fumaça quando um monstro cai), `fx_explosao` (bolas e chuva de fogo, morte dos chefes), `fx_poca` (poça de veneno borbulhando) e `fx_raio` (choque do poraquê; o jogo faz o raio tremer). Os efeitos reaproveitam os mesmos sprites e têm limite por tipo (`FX_LIMITE`, no `src/game.js`); no modo leve aparecem menos.

Se uma arte faltar, o jogo volta sozinho para a arte provisória desenhada no código (`src/art.js`).

## App no celular (GitHub Pages)

`node build.mjs && node tools/montar-app.mjs` monta a pasta `docs/` com o jogo, o `manifest.webmanifest`, os ícones e o `sw.js`, que guarda tudo no aparelho para jogar sem internet. No GitHub, o Pages publica a pasta `docs/` (Settings → Pages → Branch `main`, pasta `/docs`). Abrindo o endereço no Chrome do celular, ele oferece *Instalar app* (ou *Adicionar à tela inicial*). Quando há versão nova no GitHub, o app pega sozinho na próxima vez que abrir com internet. O progresso do app (moedas e Vila) fica separado do progresso da versão do Claude, porque são endereços diferentes.

## Vila e moedas

- Monstros às vezes soltam **moedas** (assombrados soltam 3, a Matinta 15, o Boitatá 40 e o Mapinguari 45). Elas ficam guardadas mesmo quando a noite vence.
- A **Vila Ribeirinha** (botão no título ou no fim da partida) tem quatro barracas, cada uma com um morador:

| Barraca | O que vende |
|---|---|
| Ferreiro (Seu Dico) | Braço de pescador (dano) e Canoa ligeira (velocidade) |
| Costureira (Dona Socorro) | Coração forte (vida), as **roupas** e a Dançarina de carimbó |
| Erveira (Dona Zefa) | Olho de coruja (ímã) e os **feitiços** |
| Benzedeira (Vó Benedita) | Bênção da avó (levanta uma vez por noite), Cofre de cuia e os **amuletos** |

- **Roupas** (uma por vez): Camisa de algodão grosso (+25 de vida), Chapéu de palha encantado (10% menos dano) e Gibão de couro de vaqueiro (20% menos dano, mas anda 6% mais devagar).
- **Amuletos** (um por vez): Muiraquitã de jade (puxa as almas 40% mais longe), Dente de jacaré (+15% de dano em assombrados e chefes) e Figa de guiné (8% de chance de não levar dano).
- **Feitiços** (leva um por noite): Banho de cheiro (cura 45 de vida aos poucos), Defumação (a fumaça empurra os monstros em volta e deixa lentos) e Reza forte (3 segundos sem levar dano). Na partida, o feitiço é o botão redondo no canto de baixo, à direita; no PC também sai com **E** ou **Espaço**. Depois de usar, ele recarrega (o número no botão mostra os segundos).
- Roupas, amuletos e feitiços são comprados uma vez só; depois é só tocar para usar ou tirar.
- **Passar progresso** (botão na Vila): gera um código (começa com `LM1-`) com moedas, compras, heroínas e noites vencidas. Copie num lugar (app ou link do Claude) e cole no outro; o jogo mostra quantas moedas o código tem e pede confirmação antes de trocar.
- O progresso fica salvo no navegador (`localStorage`, chave `lm_vila`). Melhorias em `VILA`, roupas e amuletos em `EQUIPS`, feitiços em `FEITICOS` (todos no `src/logic.js`). As barracas, os moradores e as falas ficam em `LOJAS`, no `src/game.js`. A Benzedeira é arte do SpriteCook (`assets/benzedeira.png`); os outros três moradores são desenhados no código (`NPC_PIX`).

## Modo de teste

A página que mostra o jogo pode avançar o tempo mandando uma mensagem para ele, por exemplo `{ lmTeste: { vida: 99999, ir: 320, seg: 10 } }` (vida infinita, pula para 5:20 e roda 10 segundos). Serve para conferir chefes e artes sem jogar a partida inteira.

Uma página de teste também pode definir `window.LM_AUTOTESTE` antes do jogo, com uma lista de etapas (`{ nome, msg, passos, passo, duracao }`). O jogo roda as etapas sozinho e mostra o fps no canto da tela. No jogo normal isso fica desligado.
