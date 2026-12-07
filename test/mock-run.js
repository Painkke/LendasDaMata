// Roda a cena do Phaser com um Phaser "falso" para pegar erros de código e de fluxo.
const vm = require('vm');
const fs = require('fs');

function mock() {
  const fn = function () { return proxy; };
  const proxy = new Proxy(fn, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'then') return undefined;
      if (k === 'width' || k === 'height' || k === 'displayHeight' || k === 'fillAlpha') return 10;
      return proxy;
    },
    apply() { return proxy; },
    construct() { return proxy; },
  });
  return proxy;
}

const handlers = {};
let gameObjects = 0;
class Scene {
  constructor() {
    this.add = new Proxy({}, { get: () => (...a) => { gameObjects++; return mock(); } });
    this.make = mock(); this.load = mock(); this.tweens = mock(); this.events = mock();
    this.anims = mock();
    this.time = { now: 0, delayedCall: (d, f) => f && f() };
    const tx = new Set();
    this.textures = { exists: k => tx.has(k), get: () => ({ getSourceImage: () => ({ width: 256, height: 256 }) }), addImage: k => tx.add(k), generate: k => tx.add(k), addSpriteSheet: k => tx.add(k), createCanvas: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} }), refresh() {} }) };
    this.cameras = { main: mock(), add: () => mock() };
    this.scale = { width: 390, height: 800, on() {}, off() {} };
    this.scene = { restart: () => { this.restarted = true; } };
    const keyObj = { isDown: false };
    this.input = {
      addPointer() {},
      on: (ev, f) => { handlers[ev] = f; },
      keyboard: { addKeys: () => new Proxy({}, { get: () => keyObj }), on: (ev, f) => { handlers['key_' + ev] = f; } },
    };
  }
}
const Phaser = { Scene, Game: function (cfg) { this.cfg = cfg; }, Math: { Clamp: (v, a, b) => Math.max(a, Math.min(b, v)) }, BlendModes: { ADD: 1 }, Scale: { RESIZE: 0 }, AUTO: 0 };

const ctx = { btoa: t => Buffer.from(t, 'binary').toString('base64'), atob: t => Buffer.from(t, 'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent, window: {}, Phaser, console, Math, Map, Set, Object, Array, String, Number, Date, Promise, setTimeout, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['src/sheets.js', 'src/decor.js', 'src/audio.js', 'src/art.js', 'src/logic.js', 'src/game.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });

ctx.LM_IMAGES = Object.fromEntries(Object.keys(ctx.LM_SHEETS).map(k => [k, { width: 100, height: 100 }]));
ctx.LM_PICIMG = Object.fromEntries(Object.keys(ctx.LM_PICS).map(k => [k, { width: 32, height: 32 }]));
if (!ctx.LM_DECOR.length) ctx.LM_DECOR.push({ src: 'x', w: 40, h: 30, nome: 'arbusto', tipo: 'alto', peso: 2 }, { src: 'y', w: 20, h: 20, nome: 'cogumelo', tipo: 'chao', peso: 1, brilho: 0x38d0ff }, { src: 'z', w: 50, h: 50, nome: 'vitoria', tipo: 'rio', peso: 1 }, { src: 'w', w: 30, h: 60, nome: 'junco', tipo: 'margem', peso: 1 }, { src: 'v', w: 60, h: 30, nome: 'rabeta', tipo: 'canoa', peso: 0 });
ctx.LM_DECORIMG = ctx.LM_DECOR.map(() => ({ width: 40, height: 40 }));
const game = ctx.startLendas();
const SceneCls = game.cfg.scene[0];

const simSrc = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('function run')[0].replace("const LM = require('../src/logic.js');", '');
vm.runInContext(simSrc, ctx);

let fails = 0;
for (let seed = 1; seed <= 3; seed++) {
  const sc = new SceneCls();
  sc.preload(); sc.create();
  if (sc.mode !== 'start' || !sc.painel) throw new Error('tela inicial não apareceu');
  handlers.pointerdown({ x: 100, y: 400, id: 1 });
  if (sc.mode !== 'play') throw new Error('não começou ao tocar');
  // joystick
  handlers.pointerdown({ x: 200, y: 500, id: 2 }); handlers.pointermove({ x: 240, y: 470, id: 2 });
  const inp = sc.readInput();
  if (!(inp.dx > 0 && inp.dy < 0)) throw new Error('joystick não funcionou: ' + JSON.stringify(inp));
  handlers.pointerup({ id: 2 });
  // pausa
  sc.togglePause(); if (!sc.paused || !sc.painel) throw new Error('pausa não abriu'); sc.togglePause(); if (sc.paused) throw new Error('pausa não fechou');
  sc.layout();
  sc.S.player.maxHp = sc.S.player.hp = seed === 3 ? 30 : 400;   // seed 3 testa a derrota
  sc.readInput = () => ctx.bot(sc.S);
  let t = 0, levelups = 0, ended = false;
  for (let f = 0; f < 60 * 460 && !ended; f++) {
    t += 16.7; sc.update(t, 16.7);
    if (sc.S.state === 'levelup') {
      for (let k = 0; k < 40 && !sc.painel; k++) { t += 16.7; sc.update(t, 16.7); }   // o painel espera o brilho de subir de nível
      if (!sc.painel) throw new Error('painel de nível não abriu');
      levelups++;
      if (levelups % 2) handlers.key_keydown({ code: 'Digit2' }); else sc.escolher(0);
      if (sc.S.state === 'levelup' && sc.S.pending === 0) throw new Error('escolha não aplicou');
    }
    if (f === 600) sc.layout();
    if (sc.mode === 'end') ended = true;
    if (f === 900 && !sc.plSheet) throw new Error('Pescadora animada não foi usada');
  }
  // vitória ou derrota bem no fim do limite: deixa a tela final aparecer
  for (let k = 0; k < 600 && (sc.S.state === 'dead' || sc.S.state === 'win') && sc.mode !== 'end'; k++) { t += 16.7; sc.update(t, 16.7); }
  console.log(`seed ${seed}: fim=${sc.S.state} t=${sc.S.t.toFixed(0)}s nivel=${sc.S.player.level} subidas=${levelups} objetos=${gameObjects} mapas: inimigos ${sc.maps.e.size}`);
  if (sc.S.state === 'dead' || sc.S.state === 'win') { if (sc.mode !== 'end' || !sc.painel) { fails++; console.log('tela final não apareceu'); } sc.painel.objs; }
}
// armas novas e evoluídas desenhadas na tela (cada caso numa cena nova)
{
  const nova = () => { const sc = new SceneCls(); sc.preload(); sc.create(); handlers.pointerdown({ x: 100, y: 400, id: 1 }); return sc; };
  let t = 0;                                    // o relógio só anda para frente, como no jogo de verdade
  for (const grupo of [['zarabatana', 'poraque', 'jaci', 'curupira', 'tercado', 'rede'], ['arpao', 'boto', 'reza', 'lamparina', 'zarabatana', 'jaci']]) {
    const sc = nova();
    sc.S.weapons = {}; grupo.forEach(k => { sc.S.weapons[k] = { lvl: 7, cd: 0.1 }; });
    sc.S.player.maxHp = sc.S.player.hp = 1e9; sc.S.t = 325;
    for (let f = 0; f < 900 && sc.mode === 'play'; f++) { t += 16.7; sc.time.now = t; sc.update(t, 16.7); if (sc.S.state === 'levelup' && sc.painel) sc.escolher(0); }
    console.log('armas evoluídas [' + grupo.join(',') + '] ok, abates:', sc.S.kills, 'estado:', sc.S.state);
  }
  const sc = nova();
  sc.S.pending = 1; sc.S.weapons = { rede: { lvl: 6, cd: 1 } }; sc.S.passives = { cuia: 1 };
  for (let f = 0; f < 60 && !sc.painel; f++) { t += 16.7; sc.update(t, 16.7); }
  if (!sc.painel || !sc.S.offer || !sc.S.offer.some(o => o.kind === 'evo')) { fails++; console.log('painel de evolução não abriu'); }
  else { sc.escolher(sc.S.offer.findIndex(o => o.kind === 'evo')); console.log('evolução escolhida:', sc.S.weapons.rede.lvl === 7 ? 'ok' : 'FALHOU'); }
}
// Vila: abre, compra, volta e começa com a melhoria
{
  const sc = new SceneCls(); sc.preload(); sc.create();
  sc.vila.moedas = 500; sc.abrirVila();
  if (sc.mode !== 'vila' || !sc.painel) { fails++; console.log('Vila não abriu'); }
  sc.comprar('vida'); sc.comprar('vida'); sc.comprar('reviver');
  console.log('Vila: nível vida', sc.vila.nivel.vida, 'reviver', sc.vila.nivel.reviver, 'moedas', sc.vila.moedas, 'vida da Pescadora', sc.S.player.maxHp);
  if (sc.S.player.maxHp !== 130 || sc.vila.moedas !== 500 - 30 - 60 - 250) { fails++; console.log('compra errada'); }
  sc.fecharVila();
  if (sc.mode !== 'start') { fails++; console.log('não voltou para o título'); }
  sc.S.state = 'dead'; sc.mode = 'play'; sc.S.moedas = 12; sc.showEnd();
  console.log('fim: moedas guardadas', sc.vila.moedas);
}
// Fase 2 (Mata Fechada) com a Dançarina: escolha salva, bloqueios, compra na Vila e a noite inteira
{
  const store = {};
  ctx.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  store.lm_escolha = JSON.stringify({ fase: 2, heroi: 'dancarina' });
  store.lm_vila = JSON.stringify({ moedas: 0, nivel: {} });
  const sc = new SceneCls(); sc.preload(); sc.create();
  if (sc.S.fase !== 2 || sc.S.heroi !== 'dancarina' || !sc.S.weapons.saia) { fails++; console.log('escolha de fase/herói não carregou'); }
  sc.startPlay(); if (sc.mode !== 'start') { fails++; console.log('começou com a escolha bloqueada'); }
  sc.vila.moedas = 400; sc.vila.venceu = { 1: true }; sc.abrirVila(); sc.comprarHeroi('dancarina');
  if (!sc.vila.herois || !sc.vila.herois.dancarina || sc.vila.moedas !== 100) { fails++; console.log('compra da dançarina falhou'); }
  sc.fecharVila(); sc.startPlay(); if (sc.mode !== 'play') { fails++; console.log('não começou depois de liberar'); }
  sc.readInput = () => ctx.bot(sc.S);
  let t = 1e6; const tipos = new Set(), ev = {};
  const orig = sc.onEvent.bind(sc); sc.onEvent = e => { ev[e.type] = (ev[e.type] || 0) + 1; orig(e); };
  for (let f = 0; f < 60 * 430 && sc.mode === 'play'; f++) {
    sc.S.player.hp = sc.S.player.maxHp = 1e9;
    t += 16.7; sc.time.now = t; sc.update(t, 16.7);
    if (sc.S.state === 'levelup' && sc.painel) sc.escolher(0);
    for (const e of sc.S.enemies) tipos.add(e.kind);
    if (f === 60 * 250 && !(sc.nevoa && sc.nevoa.visible)) { fails++; console.log('a neblina não apareceu'); }
  }
  console.log('Fase 2 com a dançarina:', sc.S.state, 't', sc.S.t.toFixed(0), 'tipos', [...tipos].join(','), 'eventos', ['estouro', 'neblina', 'pisao', 'rugido', 'tronco', 'arremesso'].map(k => k + ' ' + (ev[k] || 0)).join(', '));
  for (const k of ['macaco', 'onca', 'mapinguari']) if (!tipos.has(k)) { fails++; console.log('faltou o monstro', k); }
  if (sc.S.state === 'win' && !(sc.vila.venceu && sc.vila.venceu[2])) { fails++; console.log('vitória da fase 2 não foi guardada'); }
  sc.trocarEscolha('fase', 1); if (!sc.restarted || JSON.parse(store.lm_escolha).fase !== 1) { fails++; console.log('troca de fase não funcionou'); }
  // mapa, cartão da fase, Vila com barracas, roupa/amuleto/feitiço
  {
    const sc2 = new SceneCls(); sc2.preload(); sc2.create();
    sc2.abrirMapa(); if (sc2.mode !== 'mapa') { fails++; console.log('mapa não abriu'); }
    sc2.abrirCartao(2); sc2.cartaoHeroi = 'dancarina'; sc2.painel.rebuild();
    sc2.restarted = false; sc2.jogar(2, 'dancarina'); if (!sc2.restarted || JSON.parse(store.lm_escolha).fase !== 2) { fails++; console.log('jogar pelo cartão não reiniciou'); }
    sc2.closePanel(); sc2.mode = 'start';
    sc2.vila.moedas = 1000; sc2.abrirVila();
    for (const k of ['ferreiro', 'costureira', 'erveira', 'benzedeira']) { sc2.abrirBarraca(k); sc2.painel.rebuild(); }
    sc2.abrirBarraca('costureira'); sc2.comprarItem('roupa', 'camisa', 100);
    sc2.abrirBarraca('benzedeira'); sc2.comprarItem('amuleto', 'figa', 170);
    sc2.abrirBarraca('erveira'); sc2.comprarItem('feitico', 'reza', 190);
    if (sc2.vila.moedas !== 540 || sc2.vila.equip.roupa !== 'camisa' || sc2.vila.feitico !== 'reza' || !sc2.S.feitico || sc2.S.player.esquiva !== 0.08) { fails++; console.log('compras da Vila falharam', sc2.vila.moedas, JSON.stringify(sc2.vila.equip), sc2.vila.feitico); }
    sc2.usarItem('roupa', 'camisa'); if (sc2.vila.equip.roupa) { fails++; console.log('tirar a roupa falhou'); }
    sc2.fecharVila(); sc2.startPlay(true); sc2.readInput = () => ({ dx: 0, dy: 0 });
    let t2 = 5e6; for (let f = 0; f < 120; f++) { t2 += 16.7; sc2.time.now = t2; sc2.update(t2, 16.7); }
    sc2.lancarFeitico(); for (let f = 0; f < 60; f++) { t2 += 16.7; sc2.time.now = t2; sc2.update(t2, 16.7); }
    if (!(sc2.S.feitico.cd > 0) || !(sc2.S.player.reza > 0)) { fails++; console.log('feitiço não funcionou'); }
    console.log('Vila e feitiço: moedas', sc2.vila.moedas, 'feitiço', sc2.S.feitico.key, 'recarga', sc2.S.feitico.cd.toFixed(1));
    // as telas em vários tamanhos: celular em pé, celular deitado, tablet e PC
    const sc3 = new SceneCls(); sc3.preload(); sc3.create();
    for (const [w, h] of [[360, 640], [390, 800], [740, 340], [900, 420], [1024, 768], [1920, 900]]) {
      sc3.scale.width = w; sc3.scale.height = h; sc3.layout();
      sc3.closePanel(); sc3.mode = 'start'; sc3.showStart();
      sc3.abrirMapa(); sc3.abrirCartao(1); sc3.abrirCartao(2); sc3.painel.rebuild();
      sc3.abrirVila(); for (const k of ['ferreiro', 'costureira', 'erveira', 'benzedeira']) sc3.abrirBarraca(k);
      sc3.fecharVila();
    }
    console.log('telas em 6 tamanhos: ok');
    // dificuldade e código de progresso
    sc3.scale.width = 390; sc3.scale.height = 800; sc3.abrirCartao(1); sc3.cartaoDif = 'brava'; sc3.painel.rebuild();
    sc3.restarted = false; sc3.jogar(1, 'pescadora', 'brava'); if (!sc3.restarted || JSON.parse(store.lm_escolha).dif !== 'brava') { fails++; console.log('dificuldade não foi escolhida'); }
    const cod = ctx.LM_CODIGO.gerarCodigo({ moedas: 777, nivel: { vida: 2 }, itens: { figa: true } }, { fase: 2, heroi: 'dancarina', dif: 'brava' });
    const lido = ctx.LM_CODIGO.lerCodigo(' ' + cod + '\n');
    if (!lido || lido.v.moedas !== 777 || lido.e.dif !== 'brava') { fails++; console.log('código de progresso falhou'); }
    if (ctx.LM_CODIGO.lerCodigo(cod.replace('LM1-e', 'LM1-f'))) { fails++; console.log('código estragado passou'); }
    const Sb = ctx.LM.createGame(1, {}, { dif: 'brava' }); Sb.moedas = 10;
    // conquistas, vitória com modo sem fim e dicas
    for (const [w, h] of [[360, 640], [740, 340], [1920, 900]]) { sc3.scale.width = w; sc3.scale.height = h; sc3.abrirConquistas(0); sc3.abrirConquistas(1); sc3.abrirConquistas(5); }
    const sc4 = new SceneCls(); sc4.preload(); sc4.create(); sc4.scale.width = 390; sc4.scale.height = 800;
    sc4.vila.tutorial = false; sc4.vila.venceu = {}; sc4.startPlay(true);
    let tt = 0; for (let i = 0; i < 60 * 20; i++) { tt += 16.7; sc4.update(tt, 16.7); if (sc4.mode === 'levelup' || (sc4.painel && sc4.mode === 'play')) { if (sc4.S.state === 'levelup') sc4.escolher(0); } }
    const dicas = Object.keys(sc4.dicasVistas || {});
    sc4.S.state = 'win'; sc4.S.stats.matintaRapida = true; const m0 = sc4.vila.moedas; sc4.mode = 'play'; sc4.showEnd();
    if (!sc4.vila.conq.rio || !sc4.vila.conq.matinta) { fails++; console.log('conquistas não marcaram', JSON.stringify(sc4.vila.conq)); }
    sc4.continuarSemFim();
    if (sc4.S.state !== 'play' || sc4.mode !== 'play' || sc4.S.semFim == null) { fails++; console.log('modo sem fim não continuou'); }
    sc4.S.player.hp = 1e9; sc4.S.player.maxHp = 1e9;
    for (let i = 0; i < 60 * 200; i++) { tt += 16.7; sc4.update(tt, 16.7); if (sc4.S.state === 'levelup') sc4.escolher(0); }
    const durou = sc4.S.t - sc4.S.semFim, chefes = sc4.S.enemies.filter(e => e.kind === 'matinta').length;
    sc4.S.player.hp = 0; sc4.S.state = 'dead'; sc4.mode = 'play'; sc4.showEnd();
    if (!sc4.vila.recordes || !(sc4.vila.recordes[sc4.S.fase] >= 190) || !sc4.vila.conq.semfim) { fails++; console.log('recorde/conquista do modo sem fim falhou', JSON.stringify(sc4.vila.recordes)); }
    console.log('conquistas e sem fim: ok, dicas vistas', dicas.join(','), '| sem fim', Math.round(durou), 's, matintas vivas', chefes, '| moedas', m0, '->', sc4.vila.moedas);
    console.log('dificuldade e código: ok, código com', cod.length, 'letras, 10 moedas na brava =', ctx.LM.moedasDaPartida(Sb));
  }
}
console.log(fails ? 'FALHOU' : 'OK: cena rodou sem erros');
