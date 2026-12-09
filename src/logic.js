// Lendas da Mata — lógica da fase "Beira do Rio" (sem Phaser: dá para testar sozinha)
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Ajustes gerais da fase (mexa aqui para balancear) ----------
  const CFG = {
    W: 2400, H: 2400,          // tamanho do mapa
    RIVER: 190,                // margem do rio (lado esquerdo)
    MATINTA_T: 120,            // 2:00 chega a Matinta Perera
    FLOOD_WARN: 228,           // aviso da pororoca
    FLOOD_START: 240,          // 4:00 a maré começa a subir
    FLOOD_PEAK: 256,
    FLOOD_HOLD: 282,
    FLOOD_END: 300,
    FLOOD_REACH: 820,          // até onde a água avança (px a partir do rio)
    BOITATA_T: 330,            // 5:30 chega o Boitatá
    MAX_ENEMIES: 200,
    PLAYER_HP: 100,
    PLAYER_SPEED: 150,
    // dificuldade (ajuste aqui)
    VIDA_POR_NIVEL: 0.035,     // monstros ganham 3,5% de vida por nível da Pescadora
    MAIS_MONSTROS_POR_NIVEL: 0.006,
    ELITE_INICIO: 100,         // 1:40 começam os assombrados
    ELITE_CHANCE: 0.02,        // chance no começo (cresce com o tempo)
    ELITE_VIDA: 5,             // assombrado tem 5x mais vida
    ELITE_MAX: 6,              // no máximo 6 assombrados vivos ao mesmo tempo
    MATINTA_VIDA: 6,           // vida da Matinta = 200 + este número x nível²
    BOITATA_VIDA: 55,          // vida do Boitatá = este número x nível²
    MATINTA_MORCEGOS: 2,       // morcegos que a Matinta chama de 9 em 9 segundos
    PODERES: { visagem: true, porco: true, morcego: true, cobra: true, macaco: true, onca: true },   // liga/desliga o poder de cada monstro
    // moedas (ficam guardadas entre as partidas)
    MOEDA_CHANCE: 0.02,       // chance de um monstro comum soltar 1 moeda
    TACACA_ELITE: 0.03,       // chance de um assombrado soltar tacacá (era 0.3: vinham uns 28 por noite)
    TACACA_COMUM: 0.0008,     // chance de um monstro comum soltar tacacá
    MUIRAQUITA_COMUM: 0.0016, // chance de um monstro comum soltar muiraquitã (puxa todas as almas)
    MOEDA_ELITE: 3, MOEDA_MATINTA: 15, MOEDA_BOITATA: 40, MOEDA_MAPINGUARI: 45,
    // Fase 2: Mata Fechada
    FASE2_VIDA: 1.3,           // monstros da Mata Fechada têm 30% mais vida
    FASE2_MONSTROS: 1.35,      // e aparecem 35% mais
    ESTOURO_T: 120,            // 2:00 estouro de queixadas (duas ondas, uma de cada lado)
    MATINTA2_T: 165,           // 2:45 a Matinta também ronda a Mata Fechada
    NEBLINA_INICIO: 228,       // 3:48 a neblina começa a fechar
    NEBLINA_CHEIA: 240,        // 4:00 neblina fechada (a luz encolhe e os monstros surgem mais perto)
    NEBLINA_FIM: 300,          // 5:00 a neblina abre
    MAPINGUARI_T: 330,         // 5:30 chega o Mapinguari
    MAPINGUARI_VIDA: 32,       // vida do Mapinguari = este número x nível² (é um alvo só; o Boitatá divide o dano com o corpo)
  };

  // ---------- Vila: melhorias que ficam para sempre (compradas com moedas) ----------
  const VILA = {
    vida:    { name: 'Coração forte',     text: '+15 de vida máxima',            preco: [30, 60, 100, 150, 220] },
    dano:    { name: 'Braço de pescador', text: '+6% de dano em todas as armas', preco: [40, 80, 130, 200, 300] },
    veloz:   { name: 'Canoa ligeira',     text: 'Anda 5% mais rápido',           preco: [30, 70, 130] },
    ima:     { name: 'Olho de coruja',    text: 'Puxa as almas de 15% mais longe', preco: [20, 50, 100] },
    cofre:   { name: 'Cofre de cuia',     text: '+20% de moedas por partida',    preco: [50, 120, 250] },
    reviver: { name: 'Bênção da avó',     text: 'Levanta 1 vez por noite com meia vida', preco: [250] },
  };

  // ---------- Vila: roupas, amuletos e feitiços (comprados nas barracas) ----------
  const EQUIPS = {
    roupa: {
      camisa: { nome: 'Camisa de algodão grosso', texto: '+25 de vida máxima', preco: 100 },
      chapeu: { nome: 'Chapéu de palha encantado', texto: 'Leva 10% menos dano', preco: 130 },
      gibao:  { nome: 'Gibão de couro de vaqueiro', texto: 'Leva 20% menos dano, mas anda 6% mais devagar', preco: 200 },
    },
    amuleto: {
      jade:  { nome: 'Muiraquitã de jade', texto: 'Puxa as almas 40% mais longe', preco: 100 },
      dente: { nome: 'Dente de jacaré', texto: '+15% de dano em assombrados e chefes', preco: 150 },
      figa:  { nome: 'Figa de guiné', texto: '8% de chance de não levar dano', preco: 170 },
    },
  };
  const FEITICOS = {
    banho:     { nome: 'Banho de cheiro', texto: 'Cura 45 de vida aos poucos. Recarga de 55 s.', recarga: 55, preco: 120 },
    defumacao: { nome: 'Defumação', texto: 'A fumaça empurra os monstros em volta e deixa lentos. Recarga de 40 s.', recarga: 40, preco: 150 },
    reza:      { nome: 'Reza forte', texto: '3 segundos sem levar dano. Recarga de 50 s.', recarga: 50, preco: 190 },
  };

  // ---------- dificuldade da noite (escolhida no cartão da fase) ----------
  const DIFICULDADES = {
    tranquila: { nome: 'Tranquila', texto: 'Monstros mais fracos e em menor número', vida: 0.75, monstros: 0.85, chefe: 1, moedas: 0.75 },
    normal:    { nome: 'Normal', texto: 'A noite como ela é', vida: 1, monstros: 1, chefe: 1, moedas: 1 },
    brava:     { nome: 'Brava', texto: 'Monstros mais fortes, mais numerosos e chefe mais rápido. Paga 1,5x moedas', vida: 1.35, monstros: 1.25, chefe: 1.12, moedas: 1.5 },
  };

  // ---------- fases e heróis ----------
  const FASES = {
    1: { nome: 'Beira do Rio', rio: true },
    2: { nome: 'Mata Fechada', rio: false },
  };
  const HEROIS = {
    pescadora: { nome: 'Pescadora', arma: 'arpao', vida: 100, veloz: 1, texto: 'Equilibrada. Começa com o arpão.' },
    dancarina: { nome: 'Dançarina de carimbó', arma: 'saia', vida: 80, veloz: 1.12, preco: 300, texto: 'Mais rápida, com menos vida. Começa com a saia de carimbó.' },
  };

  const ENEMIES = {
    visagem: { hp: 10, speed: 52, dmg: 8, r: 13, xp: 1, flying: true },
    porco:   { hp: 20, speed: 58, dmg: 12, r: 15, xp: 2, charge: true },
    morcego: { hp: 6, speed: 98, dmg: 6, r: 10, xp: 1, flying: true, wobble: true },
    cobra:   { hp: 34, speed: 40, dmg: 14, r: 14, xp: 3 },
    matinta: { hp: 480, speed: 64, dmg: 20, r: 26, xp: 0, boss: true, flying: true },
    boitata: { hp: 3000, speed: 112, dmg: 24, r: 24, xp: 0, boss: true, flying: true },
    seg:     { hp: 1, speed: 0, dmg: 18, r: 17, xp: 0, flying: true },
    // Mata Fechada
    macaco:  { hp: 9, speed: 76, dmg: 6, r: 12, xp: 1 },                      // bando que joga castanhas
    onca:    { hp: 26, speed: 64, dmg: 16, r: 15, xp: 2, charge: true, bote: true },   // dá o bote
    mapinguari: { hp: 4000, speed: 46, dmg: 26, r: 40, xp: 0, boss: true },
  };

  const WEAPONS = {
    arpao: {
      name: 'Arpão', max: 6,
      desc: 'Arremessa um arpão no monstro mais perto.',
      up: { 2: '+5 de dano e arremesso mais rápido', 3: 'Atravessa 2 monstros', 4: '2 arpões por vez', 5: '+5 de dano e mais rápido', 6: '3 arpões por vez' },
      evo: { passive: 'sorte', name: 'Arpão Lendário', text: '5 arpões em leque que atravessam tudo, com +12 de dano' },
      cd: l => (l >= 7 ? 0.42 : Math.max(0.45, 1.05 - 0.12 * (l - 1))),
      dmg: l => 12 + 5 * (Math.min(l, 6) - 1) + (l >= 7 ? 12 : 0),
      count: l => (l >= 7 ? 5 : l >= 6 ? 3 : l >= 4 ? 2 : 1),
      pierce: l => (l >= 7 ? 99 : l >= 3 ? 2 : 1),
    },
    rede: {
      name: 'Rede de pesca', max: 6,
      desc: 'Joga uma rede que prende e machuca os monstros.',
      up: { 2: 'Rede maior', 3: '+dano e prende por mais tempo', 4: 'Joga 2 redes', 5: 'Rede maior', 6: '+dano e mais rápida' },
      evo: { passive: 'cuia', name: 'Rede de Arrasto', text: 'Redes enormes que puxam os monstros e prendem por mais tempo' },
      cd: l => (l >= 6 ? 2.3 : 3.0),
      r: l => 50 + (l >= 2 ? 14 : 0) + (l >= 5 ? 16 : 0) + (l >= 7 ? 30 : 0),
      dmg: l => 6 + (l >= 3 ? 6 : 0) + (l >= 6 ? 8 : 0) + (l >= 7 ? 10 : 0),
      slow: l => (l >= 7 ? 4.5 : l >= 3 ? 3.2 : 2.2),
      count: l => (l >= 4 ? 2 : 1),
      puxa: l => l >= 7,
    },
    tercado: {
      name: 'Terçado', max: 6,
      desc: 'Golpe de terçado na frente da heroína.',
      up: { 2: '+8 de dano', 3: 'Golpeia pros dois lados', 4: 'Alcance maior', 5: '+8 de dano e mais rápido', 6: 'Golpe gigante' },
      evo: { passive: 'forca', name: 'Terçado Giratório', text: 'Gira o terçado e corta tudo em volta, com +15 de dano' },
      cd: l => (l >= 7 ? 0.9 : l >= 5 ? 1.05 : 1.35),
      dmg: l => 18 + (l >= 2 ? 8 : 0) + (l >= 5 ? 8 : 0) + (l >= 6 ? 10 : 0) + (l >= 7 ? 15 : 0),
      range: l => 72 + (l >= 4 ? 22 : 0) + (l >= 6 ? 30 : 0) + (l >= 7 ? 10 : 0),
      both: l => l >= 3,
      giro: l => l >= 7,
    },
    reza: {
      name: 'Reza da benzedeira', max: 6,
      desc: 'Luzes giram em volta e queimam monstros. Dano dobrado em visagens.',
      up: { 2: '+1 luz', 3: '+dano', 4: '+1 luz', 5: 'Giro maior e +dano', 6: '+2 luzes' },
      evo: { passive: 'vida', name: 'Ladainha da Benzedeira', text: '+3 luzes num giro maior, e a reza cura 1 de vida por segundo' },
      count: l => 2 + (l >= 2 ? 1 : 0) + (l >= 4 ? 1 : 0) + (l >= 6 ? 2 : 0) + (l >= 7 ? 3 : 0),
      dmg: l => 7 + (l >= 3 ? 5 : 0) + (l >= 5 ? 5 : 0) + (l >= 7 ? 6 : 0),
      radius: l => (l >= 7 ? 120 : l >= 5 ? 95 : 76),
    },
    lamparina: {
      name: 'Fogo de lamparina', max: 6,
      desc: 'Deixa fogo no chão por onde a heroína passa.',
      up: { 2: 'Fogo maior', 3: '+dano', 4: 'Fogo dura mais', 5: 'Fogo maior e +dano', 6: 'Solta fogo mais rápido' },
      evo: { passive: 'veloz', name: 'Rastro de Fogo', text: 'A heroína deixa um rastro de fogo sem parar por onde corre' },
      cd: l => (l >= 7 ? 0.4 : l >= 6 ? 1.6 : 2.4),
      r: l => 36 + (l >= 2 ? 10 : 0) + (l >= 5 ? 12 : 0),
      dps: l => 14 + (l >= 3 ? 10 : 0) + (l >= 5 ? 12 : 0) + (l >= 7 ? 10 : 0),
      life: l => (l >= 7 ? 3.5 : l >= 4 ? 4.5 : 3.0),
    },
    boto: {
      name: 'Espírito do boto', max: 6,
      desc: 'Um boto encantado caça até 3 monstros seguidos.',
      up: { 2: '+10 de dano', 3: '2 botos por vez', 4: 'Sai mais rápido e caça 4 monstros', 5: '+12 de dano', 6: '3 botos por vez' },
      evo: { passive: 'ima', name: 'Boto Encantado', text: '5 botos por vez, cada um caça 6 monstros, com +10 de dano' },
      cd: l => (l >= 4 ? 1.3 : 1.8),
      dmg: l => 26 + (l >= 2 ? 10 : 0) + (l >= 5 ? 12 : 0) + (l >= 7 ? 10 : 0),
      count: l => (l >= 7 ? 5 : l >= 6 ? 3 : l >= 3 ? 2 : 1),
      hits: l => (l >= 7 ? 6 : l >= 4 ? 4 : 3),
    },
    zarabatana: {
      name: 'Zarabatana', max: 6,
      desc: 'Sopra dardos rápidos que envenenam os monstros.',
      up: { 2: '+1 dardo', 3: 'Veneno mais forte', 4: 'Sopra mais rápido', 5: '+1 dardo', 6: 'Veneno mais forte e dura mais' },
      evo: { passive: 'ritmo', name: 'Zarabatana do Pajé', text: 'Dardos atravessam 3 monstros e o veneno pula para os vizinhos' },
      cd: l => (l >= 4 ? 0.62 : 0.85),
      dmg: l => 6,
      count: l => 1 + (l >= 2 ? 1 : 0) + (l >= 5 ? 1 : 0) + (l >= 7 ? 1 : 0),
      poison: l => 8 + (l >= 3 ? 6 : 0) + (l >= 6 ? 6 : 0) + (l >= 7 ? 6 : 0),    // dano por segundo do veneno
      poisonT: l => (l >= 6 ? 4 : 3),
      pierce: l => (l >= 7 ? 3 : 1),
      espalha: l => l >= 7,
    },
    poraque: {
      name: 'Choque do poraquê', max: 6,
      desc: 'Um choque de peixe-elétrico que pula de monstro em monstro.',
      up: { 2: 'Pula em +2 monstros', 3: '+8 de dano', 4: 'Choca mais rápido', 5: '2 choques por vez', 6: 'Pula em +3 monstros e +8 de dano' },
      evo: { passive: 'escama', name: 'Tempestade do Poraquê', text: '3 choques por vez que pulam em 12 monstros, com +10 de dano' },
      cd: l => (l >= 4 ? 1.7 : 2.3),
      dmg: l => 16 + (l >= 3 ? 8 : 0) + (l >= 6 ? 8 : 0) + (l >= 7 ? 10 : 0),
      jumps: l => (l >= 7 ? 12 : 4 + (l >= 2 ? 2 : 0) + (l >= 6 ? 3 : 0)),
      count: l => (l >= 7 ? 3 : l >= 5 ? 2 : 1),
    },
    jaci: {
      name: 'Luz de Jaci', max: 6,
      desc: 'Raios de luar caem do céu sobre os monstros.',
      up: { 2: '+1 raio', 3: 'Área maior', 4: '+9 de dano', 5: '+1 raio e mais rápido', 6: '+1 raio' },
      evo: { passive: 'cuia', name: 'Lua Cheia', text: '+3 raios maiores, com +18 de dano' },
      cd: l => (l >= 5 ? 2.9 : 3.6),                              // mais lenta (antes 2.8 e 2.2)
      dmg: l => 20 + (l >= 4 ? 9 : 0) + (l >= 7 ? 18 : 0),        // menos dano (antes 28, +12, +20)
      r: l => (l >= 7 ? 64 : 28 + (l >= 3 ? 8 : 0)),             // área menor (antes 35 +11; antes disso 42 +14); Lua Cheia mantém 64
      count: l => 2 + (l >= 2 ? 1 : 0) + (l >= 5 ? 1 : 0) + (l >= 6 ? 1 : 0) + (l >= 7 ? 3 : 0),   // nível 6: +1 raio (antes +2)
    },
    curupira: {
      name: 'Sopro do Curupira', max: 6,
      desc: 'Uma ventania de folhas empurra e machuca os monstros em volta.',
      up: { 2: 'Ventania maior', 3: '+10 de dano', 4: 'Deixa os monstros tontos', 5: 'Sopra mais rápido', 6: 'Ventania maior e +10 de dano' },
      evo: { passive: 'veloz', name: 'Fúria do Curupira', text: 'Ventania gigante e mais frequente, com +15 de dano e tontura longa' },
      cd: l => (l >= 7 ? 2.4 : l >= 5 ? 3.0 : 3.8),
      dmg: l => 10 + (l >= 3 ? 10 : 0) + (l >= 6 ? 10 : 0) + (l >= 7 ? 15 : 0),
      r: l => 105 + (l >= 2 ? 20 : 0) + (l >= 6 ? 20 : 0) + (l >= 7 ? 35 : 0),
      empurra: l => (l >= 7 ? 90 : 60),
      tonto: l => (l >= 7 ? 1.4 : l >= 4 ? 0.7 : 0),
    },
  };

  WEAPONS.saia = {
    name: 'Saia de carimbó', max: 6, so: 'dancarina',
    desc: 'A dançarina gira e a saia solta uma onda colorida que machuca e empurra.',
    up: { 2: 'Onda maior', 3: '+7 de dano', 4: 'Onda maior', 5: 'Dois giros seguidos', 6: '+9 de dano' },
    evo: { passive: 'ritmo', name: 'Roda de Carimbó', text: 'Três giros seguidos, maiores, que deixam os monstros tontos' },
    cd: l => (l >= 7 ? 1.25 : l >= 5 ? 1.6 : 1.9),
    dmg: l => 11 + (l >= 3 ? 7 : 0) + (l >= 6 ? 9 : 0) + (l >= 7 ? 12 : 0),
    r: l => 98 + (l >= 2 ? 22 : 0) + (l >= 4 ? 22 : 0) + (l >= 7 ? 36 : 0),
    giros: l => 1 + (l >= 5 ? 1 : 0) + (l >= 7 ? 1 : 0),
    empurra: l => (l >= 7 ? 38 : 28),
    tonto: l => (l >= 7 ? 0.8 : 0),
  };

  const PASSIVES = {
    vida:   { name: 'Coração da mata', max: 5, text: '+20 de vida máxima e cura 20' },
    veloz:  { name: 'Pés de vento', max: 4, text: 'Anda 8% mais rápido' },
    ima:    { name: 'Ímã do rio', max: 4, text: 'Puxa as almas de mais longe' },
    forca:  { name: 'Força do açaí', max: 5, text: '+10% de dano em todas as armas' },
    ritmo:  { name: 'Ritmo do carimbó', max: 4, text: 'Todas as armas atacam 7% mais rápido' },
    cuia:   { name: 'Cuia grande', max: 4, text: '+12% de área em todas as armas' },
    escama: { name: 'Escama de pirarucu', max: 4, text: 'Recebe 8% menos dano' },
    sorte:  { name: 'Sorte do muiraquitã', max: 2, text: '+1 arpão, boto, dardo, rede e raio de luar por vez' },
  };
  const MAX_ARMAS = 6;              // quantas armas a Pescadora carrega de uma vez

  // bonus = níveis comprados na Vila, ex.: { vida: 2, dano: 1 }
  // opcoes = { fase: 1 ou 2, heroi: 'pescadora' ou 'dancarina' }
  function createGame(seed, bonus, opcoes) {
    bonus = bonus || {};
    const op = opcoes || {}, dif = DIFICULDADES[op.dif] ? op.dif : 'normal', D = DIFICULDADES[dif], fase = FASES[op.fase] ? op.fase : 1, heroi = HEROIS[op.heroi] ? op.heroi : 'pescadora', H = HEROIS[heroi];
    const minX = FASES[fase].rio ? CFG.RIVER : 0;      // sem rio, o mapa vai até a borda
    const rng = mulberry32(seed || (Date.now() & 0xffffffff));
    const S = {
      rng, t: 0, state: 'play', nextId: 1, kills: 0,
      player: {
        x: CFG.W / 2, y: CFG.H / 2, hp: CFG.PLAYER_HP, maxHp: CFG.PLAYER_HP,
        speedMul: 1, pickup: 90, face: 1, inv: 0, level: 1, xp: 0, next: 5,
        mDano: 1, mCd: 1, mArea: 1, extra: 0, mDefesa: 1,
        inWater: false, moving: false,
      },
      fase, heroi, dif, D, minX, neblina: 0, semFim: null, proxSemFim: 0,
      stats: { matintaRapida: false, feiticos: 0, abaixoMetade: false }, ondas: [], mapinguari: null,
      weapons: { [H.arma]: { lvl: 1, cd: 0.5 } },
      passives: {},
      enemies: [], projs: [], eprojs: [], effects: [], gems: [], orbs: [], pocas: [], chuvas: [],
      events: [], pending: 0, offer: null,
      spawnAcc: 0, whistle: 0, floodX: FASES[fase].rio ? CFG.RIVER : -1e9,
      flags: {}, itemCd: 35, itemN: 0, boss: null, boitata: null, winTimer: -1, orbAngle: 0,
      moedas: 0, bonus,
    };
    const p = S.player, b = k => bonus[k] || 0;
    p.maxHp = p.hp = H.vida + 15 * b('vida');
    p.mDano = 1 + 0.06 * b('dano');
    p.speedMul = H.veloz * (1 + 0.05 * b('veloz'));
    p.pickup = 90 * (1 + 0.15 * b('ima'));
    p.reviver = b('reviver');
    // roupa e amuleto escolhidos na Vila
    const eq = op.equip || {};
    if (eq.roupa === 'camisa') { p.maxHp += 25; p.hp = p.maxHp; }
    if (eq.roupa === 'chapeu') p.mDefesa *= 0.9;
    if (eq.roupa === 'gibao') { p.mDefesa *= 0.8; p.speedMul *= 0.94; }
    if (eq.amuleto === 'jade') p.pickup *= 1.4;
    if (eq.amuleto === 'dente') p.mForte = 1.15;
    if (eq.amuleto === 'figa') p.esquiva = 0.08;
    // feitiço: um por noite, usado no botão (ou na barra de espaço)
    S.feitico = FEITICOS[op.feitico] ? { key: op.feitico, cd: 0, max: FEITICOS[op.feitico].recarga } : null;
    return S;
  }

  function usarFeitico(S) {
    const f = S.feitico, p = S.player;
    if (!f || f.cd > 0 || S.state !== 'play') return false;
    f.cd = f.max; S.stats.feiticos++;
    if (f.key === 'banho') p.curaT = 5;                      // cura 9 por segundo durante 5 s
    else if (f.key === 'reza') { p.inv = Math.max(p.inv, 3); p.reza = 3; }
    else if (f.key === 'defumacao') {
      for (const e of S.enemies) {
        if (e.dead || e.kind === 'seg') continue;
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d > 250) continue;
        if (!ENEMIES[e.kind].boss && !(e.estouro > 0)) {
          const k = (260 - d) * 0.75 * (e.elite ? 0.5 : 1);
          e.x = Math.max(S.minX + 6, Math.min(CFG.W - 6, e.x + dx / d * k));
          e.y = Math.max(6, Math.min(CFG.H - 6, e.y + dy / d * k));
        }
        e.slow = Math.max(e.slow || 0, 3);
        hurtEnemy(S, e, 15, true);
      }
    }
    emit(S, 'feitico', { key: f.key, x: p.x, y: p.y });
    return true;
  }

  // ---------- utilidades ----------
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  function emit(S, type, data) { S.events.push(Object.assign({ type }, data || {})); }

  function nearestEnemy(S, x, y, maxD, skip) {
    let best = null, bd = maxD ? maxD * maxD : Infinity;
    for (const e of S.enemies) {
      if (e.dead || e.kind === 'seg' || (skip && skip.has(e.id))) continue;
      const d = dist2(x, y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function floodXAt(t) {
    const R = CFG.RIVER, M = CFG.RIVER + CFG.FLOOD_REACH;
    if (t < CFG.FLOOD_START || t >= CFG.FLOOD_END) return R;
    if (t < CFG.FLOOD_PEAK) { const k = (t - CFG.FLOOD_START) / (CFG.FLOOD_PEAK - CFG.FLOOD_START); return R + (M - R) * (1 - Math.pow(1 - k, 2)); }
    if (t < CFG.FLOOD_HOLD) return M + Math.sin(t * 2) * 12;
    const k = (t - CFG.FLOOD_HOLD) / (CFG.FLOOD_END - CFG.FLOOD_HOLD); return M + (R - M) * k;
  }

  // ---------- inimigos ----------
  function spawnEnemy(S, kind, x, y, elite) {
    const d = ENEMIES[kind];
    // os monstros ficam mais fortes com o tempo e com o nível da Pescadora (as armas crescem rápido)
    const L = S.player.level;
    const hpMul = d.boss ? 1 : (1 + S.t / 150) * (1 + CFG.VIDA_POR_NIVEL * (L - 1)) * (elite ? CFG.ELITE_VIDA : 1) * (S.fase === 2 ? CFG.FASE2_VIDA : 1) * S.D.vida;
    const hpChefe = Math.sqrt(S.D.vida);           // chefes: a dificuldade pesa menos (são um alvo só)
    const hp = kind === 'boitata' ? Math.max(d.hp, CFG.BOITATA_VIDA * L * L) * hpChefe : kind === 'mapinguari' ? Math.max(d.hp, CFG.MAPINGUARI_VIDA * L * L) * hpChefe
      : kind === 'matinta' ? Math.max(d.hp, 200 + CFG.MATINTA_VIDA * L * L) * hpChefe : d.hp * hpMul;
    const e = {
      id: S.nextId++, nasceu: S.t, kind, x, y, hp, maxHp: hp, r: d.r * (elite ? 1.4 : 1), elite: !!elite,
      flash: 0, slow: 0, dead: false, face: 1, phase: S.rng() * TAU,
      chargeCd: 1 + S.rng() * 2, chargeT: 0, prep: 0, cvx: 0, cvy: 0, whistleCd: 4,
      spitCd: kind === 'cobra' ? 2 + S.rng() * 3 : kind === 'macaco' ? 1.5 + S.rng() * 2 : 3, lado: S.rng() < 0.5 ? -1 : 1,
      rasanteCd: 2 + S.rng() * 4, rasante: 0,
      pisca: kind === 'visagem' && (elite || S.rng() < 0.15), piscaCd: 4 + S.rng() * 6, sumindo: 0, surge: 0,
      chamaCd: 6,
    };
    S.enemies.push(e);
    return e;
  }

  function spawnPos(S, minR, maxR) {
    const p = S.player;
    for (let i = 0; i < 10; i++) {
      const a = S.rng() * TAU, r = minR + S.rng() * (maxR - minR);
      const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (x > S.minX + 20 && x < CFG.W - 20 && y > 20 && y < CFG.H - 20) return { x, y };
    }
    return { x: Math.min(CFG.W - 30, p.x + minR), y: p.y };
  }

  function pickKind(S) {
    const t = S.t, r = S.rng();
    if (S.fase === 2) {                // Mata Fechada
      if (S.neblina > 0.5) return r < 0.42 ? 'visagem' : r < 0.68 ? 'onca' : r < 0.86 ? 'macaco' : 'morcego';   // da neblina saem visagens e onças
      if (t < 60) return r < 0.62 ? 'visagem' : 'macaco';
      if (t < 150) return r < 0.3 ? 'visagem' : r < 0.58 ? 'macaco' : r < 0.8 ? 'onca' : r < 0.92 ? 'morcego' : 'porco';
      return r < 0.22 ? 'visagem' : r < 0.46 ? 'macaco' : r < 0.68 ? 'onca' : r < 0.9 ? 'morcego' : 'porco';
    }
    if (t < 60) return r < 0.7 ? 'visagem' : 'porco';
    if (t < 150) return r < 0.45 ? 'visagem' : r < 0.75 ? 'porco' : 'morcego';
    return r < 0.33 ? 'visagem' : r < 0.58 ? 'porco' : r < 0.82 ? 'morcego' : 'cobra';
  }

  function spawner(S, dt) {
    let rate = (0.75 + S.t / 64 + Math.pow(S.t / 145, 2)) * (1 + CFG.MAIS_MONSTROS_POR_NIVEL * (S.player.level - 1));    // monstros por segundo
    if (S.fase === 2) rate *= CFG.FASE2_MONSTROS;
    rate *= S.D.monstros;
    if (S.boitata) rate *= 0.45;
    if (S.mapinguari) rate *= 0.33;     // na luta com o Mapinguari vêm menos monstros (a mata já é cheia)
    if (S.fase === 1 && S.t >= CFG.FLOOD_START && S.t < CFG.FLOOD_END) rate *= 0.8;
    S.spawnAcc += rate * dt;
    while (S.spawnAcc >= 1) {
      S.spawnAcc -= 1;
      if (S.enemies.length >= CFG.MAX_ENEMIES) { S.spawnAcc = 0; break; }
      const kind = pickKind(S);
      const perto = S.neblina > 0.5 ? 0.7 : 1;     // na neblina os monstros surgem mais perto
      const elites = S.enemies.reduce((n, o) => n + (o.elite && !o.dead ? 1 : 0), 0);
      if (kind === 'morcego') {          // morcegos vêm em bando
        const c = spawnPos(S, 480 * perto, 560 * perto);
        for (let i = 0; i < 4; i++) spawnEnemy(S, 'morcego', c.x + (S.rng() - 0.5) * 60, c.y + (S.rng() - 0.5) * 60);
      } else if (kind === 'macaco') {    // macacos também vêm em bando (de 3)
        const c = spawnPos(S, 470 * perto, 560 * perto);
        for (let i = 0; i < 3; i++) spawnEnemy(S, 'macaco', c.x + (S.rng() - 0.5) * 70, c.y + (S.rng() - 0.5) * 70, i === 0 && S.t >= CFG.ELITE_INICIO && elites < CFG.ELITE_MAX && S.rng() < 0.08);
      } else {
        const c = spawnPos(S, 460 * perto, 600 * perto);
        const elite = S.t >= CFG.ELITE_INICIO && elites < CFG.ELITE_MAX && S.rng() < Math.min(0.05, CFG.ELITE_CHANCE + S.t / 9000);
        spawnEnemy(S, kind, c.x, c.y, elite);
      }
    }
  }

  function hurtEnemy(S, e, dmg, semEmpurrao) {
    if (e.dead) return;
    dmg *= S.player.mDano;                                   // Força do açaí
    if (S.player.mForte && (e.elite || e.kind === 'seg' || ENEMIES[e.kind].boss)) dmg *= S.player.mForte;   // Dente de jacaré
    if (e.kind === 'seg') { e.flash = 0.08; e = S.boitata; if (!e || e.dead) return; dmg *= 0.6; }
    e.hp -= dmg; e.flash = 0.08;
    // empurrão: o monstro recua um pouco ao apanhar (chefes não; veneno e fogo também não empurram)
    if (!ENEMIES[e.kind].boss && !semEmpurrao) {
      const p = S.player, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(9, 2 + dmg * 0.25) * (e.elite ? 0.3 : 1);
      e.x += dx / d * k; e.y += dy / d * k;
    }
    emit(S, 'hit', { x: e.x, y: e.y, dmg: Math.round(dmg), kind: e.kind });
    if (e.hp <= 0) killEnemy(S, e);
  }

  function killEnemy(S, e) {
    e.dead = true;
    const d = ENEMIES[e.kind];
    if (e.kind !== 'seg') S.kills++;
    if (d.xp) dropGem(S, e.x, e.y, d.xp);
    if (e.elite) {                                  // assombrado: chuva de almas e às vezes um tacacá
      for (let i = 0; i < 6; i++) dropGem(S, e.x + (S.rng() - 0.5) * 50, e.y + (S.rng() - 0.5) * 50, d.xp);
      if (S.rng() < CFG.TACACA_ELITE) dropSpecial(S, e.x, e.y, 'tacaca');
    }
    if (!d.boss && e.kind !== 'seg') {             // presente raro de monstro comum
      const r = S.rng();
      if (r < CFG.TACACA_COMUM) dropSpecial(S, e.x, e.y, 'tacaca');
      else if (r < CFG.TACACA_COMUM + CFG.MUIRAQUITA_COMUM) dropSpecial(S, e.x, e.y, 'muiraquita');
    }
    if (e.elite) dropMoeda(S, e.x, e.y, CFG.MOEDA_ELITE);
    else if (!d.boss && e.kind !== 'seg' && S.rng() < CFG.MOEDA_CHANCE) dropMoeda(S, e.x, e.y, 1);
    if (e.kind === 'matinta') dropMoeda(S, e.x + 20, e.y, CFG.MOEDA_MATINTA);
    emit(S, 'kill', { x: e.x, y: e.y, kind: e.kind, elite: e.elite });
    // Zarabatana do Pajé: o veneno pula para os vizinhos
    if (e.poison > 0 && S.weapons.zarabatana && WEAPONS.zarabatana.espalha(S.weapons.zarabatana.lvl)) {
      for (const o of S.enemies) if (!o.dead && o !== e && dist2(o.x, o.y, e.x, e.y) < 80 * 80) { o.poison = Math.max(o.poison || 0, e.poison); o.poisonDps = e.poisonDps; }
    }
    if (e.kind === 'matinta') {
      if (S.t - e.nasceu <= 30) S.stats.matintaRapida = true;   // conquista: Matinta em até 30 s
      if (S.boss === e) S.boss = null;
      S.whistle = 0;
      S.gems.push({ id: S.nextId++, x: e.x, y: e.y, v: 0, special: 'bau', pull: false });
      emit(S, 'banner', { text: 'A Matinta fugiu! Pegue o baú.' });
    }
    if (e.kind === 'mapinguari') {
      S.mapinguari = null; S.boss = null; S.winTimer = 1.5; S.ondas.length = 0;
      S.moedas += CFG.MOEDA_MAPINGUARI; emit(S, 'moeda', { n: CFG.MOEDA_MAPINGUARI });
      emit(S, 'banner', { text: 'O Mapinguari caiu! A mata está salva.' });
    }
    if (e.kind === 'boitata') {
      for (const s of S.enemies) if (s.kind === 'seg') { s.dead = true; emit(S, 'kill', { x: s.x, y: s.y, kind: 'seg' }); }
      S.boitata = null; S.boss = null; S.winTimer = 1.5;
      S.moedas += CFG.MOEDA_BOITATA; emit(S, 'moeda', { n: CFG.MOEDA_BOITATA });
      emit(S, 'banner', { text: 'O Boitatá apagou!' });
    }
  }

  function dropSpecial(S, x, y, kind) {
    S.gems.push({ id: S.nextId++, x, y, v: 0, special: kind, pull: false });
    if (kind === 'tacaca') S.tacacasSoltos = (S.tacacasSoltos || 0) + 1;
  }

  function dropMoeda(S, x, y, n) {
    S.gems.push({ id: S.nextId++, x: x + (S.rng() - 0.5) * 16, y: y + (S.rng() - 0.5) * 16, v: 0, moeda: n, pull: false });
  }

  function dropGem(S, x, y, v) {
    if (S.gems.length > 260) { const g = S.gems[Math.floor(S.rng() * S.gems.length)]; if (!g.special && !g.moeda) { g.v += v; return; } }
    S.gems.push({ id: S.nextId++, x: x + (S.rng() - 0.5) * 8, y: y + (S.rng() - 0.5) * 8, v, pull: false });
  }

  function updateEnemies(S, dt) {
    const p = S.player;
    const whistleMul = S.whistle > 0 ? 1.4 : 1;
    for (const e of S.enemies) {
      if (e.dead || e.kind === 'seg') continue;
      const d = ENEMIES[e.kind];
      e.flash = Math.max(0, e.flash - dt);
      if (e.estouro > 0) {                        // queixada do estouro: corre reto e some do outro lado
        e.estouro -= dt; e.x += e.cvx * dt; e.y += e.cvy * dt;
        if (e.estouro <= 0 || e.x < -60 || e.x > CFG.W + 60) e.dead = true;
        continue;
      }
      e.slow = Math.max(0, e.slow - dt);
      if (e.poison > 0) {                         // veneno da zarabatana
        e.poison -= dt; e.poisonAcc = (e.poisonAcc || 0) + e.poisonDps * dt;
        if (e.poisonAcc >= 5 || e.poison <= 0) { const v = e.poisonAcc; e.poisonAcc = 0; hurtEnemy(S, e, v, true); if (e.dead) continue; }
      }
      if (e.tonto > 0) { e.tonto -= dt; continue; }  // tonto com o sopro do Curupira: fica parado
      let dx = p.x - e.x, dy = p.y - e.y;
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      let sp = d.speed * (e.slow > 0 ? 0.45 : 1) * (d.boss ? S.D.chefe : whistleMul * (1 + S.t / 1400)) * (e.elite ? 1.1 : 1);
      if (!d.flying && e.x < S.floodX) sp *= 0.55;
      if (d.wobble) { const w = Math.sin(S.t * 6 + e.phase) * 0.7; const nx = dx - dy * w, ny = dy + dx * w; const l = Math.hypot(nx, ny) || 1; dx = nx / l; dy = ny / l; }

      if (d.charge) {
        if (e.chargeT > 0) {
          e.chargeT -= dt; e.x += e.cvx * dt; e.y += e.cvy * dt;
          e.x = Math.max(S.minX + 6, Math.min(CFG.W - 6, e.x)); e.y = Math.max(6, Math.min(CFG.H - 6, e.y));
          continue;
        }
        // antes da investida o porco para e cava o chão (a linha vermelha avisa a direção)
        if (e.prep > 0) { e.prep -= dt; if (e.prep <= 0) { e.chargeT = e.boteDur || 0.55; emit(S, 'charge', { id: e.id, kind: e.kind }); if (d.bote && e.elite && !e.segundoBote) e.segundoBote = 0.35; } continue; }
        if (e.segundoBote > 0) {                   // onça assombrada: logo depois do primeiro, mira de novo e dá o segundo bote
          e.segundoBote -= dt;
          if (e.segundoBote <= 0) { e.segundoBote = -1; e.prep = 0.4; e.cvx = dx * 440; e.cvy = dy * 440; e.boteDur = 0.42; }
          continue;
        }
        if (e.segundoBote < 0 && e.chargeT <= 0) e.segundoBote = 0;
        e.chargeCd -= dt;
        if (d.bote) {                                // onça: chega mais perto e dá o bote, rápido e curto
          if (e.chargeCd <= 0 && len < 250 && e.slow <= 0) {
            const v = e.elite ? 440 : 390;
            e.chargeCd = 2.6 + S.rng() * 1.2; e.prep = CFG.PODERES.onca ? 0.6 : 0.001; e.cvx = dx * v; e.cvy = dy * v; e.boteDur = 0.42;
          }
        } else if (e.chargeCd <= 0 && len < 260 && e.slow <= 0) {
          const v = e.elite ? 270 : 230;
          e.chargeCd = 3 + S.rng() * 1.5; e.prep = CFG.PODERES.porco ? 0.5 : 0.001; e.cvx = dx * v; e.cvy = dy * v;
          // o queixada assombrado puxa o bando: os porcos em volta investem junto
          if (e.elite && CFG.PODERES.porco) for (const o of S.enemies) {
            if (o === e || o.dead || o.kind !== 'porco' || o.estouro > 0 || o.prep > 0 || o.chargeT > 0 || dist2(o.x, o.y, e.x, e.y) > 170 * 170) continue;
            const ox = p.x - o.x, oy = p.y - o.y, ol = Math.hypot(ox, oy) || 1;
            o.prep = 0.5; o.chargeCd = 3 + S.rng() * 1.5; o.cvx = ox / ol * 230; o.cvy = oy / ol * 230;
          }
        }
      }

      // visagem: some e reaparece mais perto (com aviso: ela desbota antes)
      if (e.pisca && S.t > 90 && CFG.PODERES.visagem) {
        if (e.surge > 0) e.surge -= dt;
        if (e.sumindo > 0) {
          e.sumindo -= dt;
          if (e.sumindo <= 0) {
            const a = S.rng() * TAU, r = 160 + S.rng() * 50;
            e.x = Math.max(S.minX + 20, Math.min(CFG.W - 20, p.x + Math.cos(a) * r));
            e.y = Math.max(20, Math.min(CFG.H - 20, p.y + Math.sin(a) * r));
            e.surge = 0.35; emit(S, 'pisca', { x: e.x, y: e.y });
          }
          continue;
        }
        e.piscaCd -= dt;
        // no máximo uma visagem some de cada vez (a cada 2 segundos)
        if (e.piscaCd <= 0 && len > 240 && len < 460 && S.piscaGlobal <= 0) { S.piscaGlobal = 2; e.piscaCd = 7 + S.rng() * 4; e.sumindo = 0.5; emit(S, 'pisca', { x: e.x, y: e.y }); continue; }
      }

      // morcego: rasante rápido de vez em quando
      if (e.kind === 'morcego' && CFG.PODERES.morcego) {
        e.rasanteCd -= dt;
        if (e.rasante > 0) { e.rasante -= dt; sp *= 1.7; }
        else if (e.rasanteCd <= 0 && len > 90 && len < 300) { e.rasante = 0.4; e.rasanteCd = 6 + S.rng() * 3; }
      }

      // cobra do igapó: cospe veneno onde a Pescadora está (vira uma poça)
      if (e.kind === 'cobra' && CFG.PODERES.cobra) {
        e.spitCd -= dt;
        if (e.spitCd <= 0 && len > 110 && len < 330) {
          e.spitCd = 6 + S.rng() * 2.5;
          const n = e.elite ? 3 : 1;
          for (let i = 0; i < n; i++) {
            const tx = p.x + (i ? (S.rng() - 0.5) * 140 : 0), ty = p.y + (i ? (S.rng() - 0.5) * 140 : 0);
            S.eprojs.push({ id: S.nextId++, kind: 'veneno', x: e.x, y: e.y, x0: e.x, y0: e.y, tx, ty, t: 0, dur: 0.85, life: 1, h: 0, r: 0 });
          }
          emit(S, 'cuspe_cobra', { x: e.x, y: e.y });
        }
      }

      // Matinta chama morcegos
      if (e.kind === 'matinta') {
        e.chamaCd -= dt;
        if (e.chamaCd <= 0) {
          e.chamaCd = 9;
          for (let i = 0; i < CFG.MATINTA_MORCEGOS && S.enemies.length < CFG.MAX_ENEMIES + 10; i++) spawnEnemy(S, 'morcego', e.x + (S.rng() - 0.5) * 70, e.y + (S.rng() - 0.5) * 70);
          emit(S, 'invoca', { x: e.x, y: e.y });
        }
      }

      if (e.kind === 'matinta') {
        e.whistleCd -= dt;
        if (e.whistleCd <= 0) { e.whistleCd = 7; S.whistle = 3; emit(S, 'whistle', { x: e.x, y: e.y }); }
        e.life = (e.life || 0) + dt;
        e.blinkCd = (e.blinkCd === undefined ? 5 : e.blinkCd) - dt;
        if (len > 280 && e.blinkCd <= 0) {           // some e reaparece perto (é bruxa!)
          e.blinkCd = 6;
          emit(S, 'blink', { x: e.x, y: e.y });
          const a = S.rng() * TAU;
          e.x = Math.max(S.minX + 30, Math.min(CFG.W - 30, p.x + Math.cos(a) * 170));
          e.y = Math.max(30, Math.min(CFG.H - 30, p.y + Math.sin(a) * 170));
          emit(S, 'blink', { x: e.x, y: e.y });
        }
        if (e.life > 75) { e.dead = true; if (S.boss === e) S.boss = null; S.whistle = 0; emit(S, 'banner', { text: 'A Matinta sumiu na mata...' }); continue; }
      }

      if (e.kind === 'boitata') { moveBoitata(S, e, dt); continue; }
      if (e.kind === 'mapinguari') { moveMapinguari(S, e, dt); continue; }

      // macaco assombrado: não chega muito perto; rodeia e joga castanhas
      if (e.kind === 'macaco') {
        if (len < 150) { dx = -dx; dy = -dy; sp *= 0.8; }
        else if (len < 230) { const t = dx; dx = -dy * e.lado; dy = t * e.lado; sp *= 0.75; }
        e.spitCd -= dt;
        if (CFG.PODERES.macaco && e.spitCd <= 0 && len < 340 && S.eprojs.length < 40 && (S.arremessoGlobal || 0) <= 0) {
          e.spitCd = 3 + S.rng() * 2; S.arremessoGlobal = 0.22;     // no máximo uns 4 arremessos por segundo na tela
          const n = e.elite ? 3 : 1, base = Math.atan2(p.y - e.y, p.x - e.x);
          for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * 0.26;
            S.eprojs.push({ id: S.nextId++, kind: 'castanha', x: e.x, y: e.y - 4, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, life: 2.4, dmg: 8, r: 7 });
          }
          emit(S, 'arremesso', { x: e.x, y: e.y });
        }
      }

      e.x += dx * sp * dt; e.y += dy * sp * dt;
      if (Math.abs(dx) > 0.15) e.face = dx > 0 ? 1 : -1;
      e.x = Math.max(S.minX + 6, Math.min(CFG.W - 6, e.x));
      e.y = Math.max(6, Math.min(CFG.H - 6, e.y));
    }

    // separação simples para não virar uma bola só
    const E = S.enemies, n = E.length;
    for (let i = 0; i < n; i++) {
      const a = E[i]; if (a.dead || ENEMIES[a.kind].boss || a.kind === 'seg') continue;
      for (let j = i + 1; j < n; j++) {
        const b = E[j]; if (b.dead || ENEMIES[b.kind].boss || b.kind === 'seg') continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r - 6;
        if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < rr) { const push = (rr - d) * 0.25 / d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
      }
    }
  }

  function moveMapinguari(S, e, dt) {
    const p = S.player, dx = p.x - e.x, dy = p.y - e.y, len = Math.hypot(dx, dy) || 1;
    if (!e.fase2 && e.hp < e.maxHp * 0.5) {
      e.fase2 = true; e.atkCd = Math.min(e.atkCd, 1);
      emit(S, 'banner', { text: 'O Mapinguari ficou FURIOSO!', big: true }); emit(S, 'rugido', { x: e.x, y: e.y, forte: true });
    }
    if (e.atk) {                                   // preparando o golpe: fica parado (dá para fugir)
      e.atkT -= dt;
      if (e.atkT <= 0) { golpeMapinguari(S, e); e.atk = null; }
      return;
    }
    e.atkCd = (e.atkCd === undefined ? 2.5 : e.atkCd) - dt;
    if (e.atkCd <= 0) {
      const r = S.rng();
      e.atk = len < 230 ? (r < 0.7 ? 'pisao' : 'rugido') : (r < 0.6 ? 'tronco' : r < 0.82 ? 'pisao' : 'rugido');
      e.atkT = e.atk === 'pisao' ? 0.75 : e.atk === 'tronco' ? 0.6 : 0.55;
      e.mira = Math.atan2(dy, dx);
      e.atkCd = (e.fase2 ? 2.2 : 3.2) + S.rng() * 0.8;
      emit(S, 'mapinguari_prep', { atk: e.atk, x: e.x, y: e.y, ang: e.mira });
      return;
    }
    const sp = ENEMIES.mapinguari.speed * S.D.chefe * (e.fase2 ? 1.35 : 1) * (e.slow > 0 ? 0.6 : 1);
    e.x += dx / len * sp * dt; e.y += dy / len * sp * dt;
    if (Math.abs(dx) > 8) e.face = dx > 0 ? 1 : -1;
    e.x = Math.max(S.minX + 30, Math.min(CFG.W - 30, e.x)); e.y = Math.max(30, Math.min(CFG.H - 30, e.y));
    if (e.fase2) {                                 // na fúria, chama um bando de macacos
      e.macacoCd = (e.macacoCd === undefined ? 4 : e.macacoCd) - dt;
      if (e.macacoCd <= 0) {
        e.macacoCd = 11;
        for (let i = 0; i < 3 && S.enemies.length < CFG.MAX_ENEMIES + 10; i++) spawnEnemy(S, 'macaco', e.x + (S.rng() - 0.5) * 90, e.y + (S.rng() - 0.5) * 90);
        emit(S, 'invoca', { x: e.x, y: e.y });
      }
    }
  }

  function golpeMapinguari(S, e) {
    const p = S.player;
    if (e.atk === 'pisao') {                       // pisão: uma onda de terra sai dele (pule por cima ficando longe ou atravesse no vão)
      S.ondas.push({ id: S.nextId++, x: e.x, y: e.y, r: 26, max: e.fase2 ? 300 : 250, v: 330, hit: false, dmg: 18 });
      if (e.fase2) S.ondas.push({ id: S.nextId++, x: e.x, y: e.y, r: -110, max: 300, v: 330, hit: false, dmg: 18 });
      emit(S, 'pisao', { x: e.x, y: e.y });
    } else if (e.atk === 'rugido') {               // rugido: a heroína fica lenta e os monstros correm mais
      S.whistle = Math.max(S.whistle, 2.5); p.lento = 1.4;
      emit(S, 'rugido', { x: e.x, y: e.y });
    } else {                                       // arranca um tronco e arremessa
      const n = e.fase2 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const a = e.mira + (i - (n - 1) / 2) * 0.32;
        S.eprojs.push({ id: S.nextId++, kind: 'tronco', x: e.x, y: e.y - 10, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, life: 3, dmg: 16, r: 15 });
      }
      emit(S, 'tronco', { x: e.x, y: e.y });
    }
  }

  function spawnMapinguari(S) {
    const c = spawnPos(S, 480, 560);
    const e = spawnEnemy(S, 'mapinguari', c.x, c.y);
    e.atkCd = 2.5;
    S.boss = e; S.mapinguari = e;
    emit(S, 'banner', { text: 'O MAPINGUARI ACORDOU!', big: true });
    emit(S, 'boss', { kind: 'mapinguari' });
  }

  // estouro de queixadas: um paredão de porcos atravessa a tela, com duas brechas para escapar
  function estouroDeQueixadas(S, lado) {
    const p = S.player, x0 = p.x - lado * 700, v = 300 * lado;
    const b1 = 2 + Math.floor(S.rng() * 4), b2 = 8 + Math.floor(S.rng() * 3);
    for (let i = 0; i < 13; i++) {
      if (i === b1 || i === b2) continue;
      const e = spawnEnemy(S, 'porco', x0 + (S.rng() - 0.5) * 40, p.y + (i - 6) * 52);
      e.estouro = 4.8; e.cvx = v; e.cvy = 0; e.face = lado;
    }
    emit(S, 'estouro', { lado });
  }

  function neblinaAt(t) {
    if (t < CFG.NEBLINA_INICIO || t >= CFG.NEBLINA_FIM + 8) return 0;
    if (t < CFG.NEBLINA_CHEIA) return (t - CFG.NEBLINA_INICIO) / (CFG.NEBLINA_CHEIA - CFG.NEBLINA_INICIO);
    if (t < CFG.NEBLINA_FIM) return 1;
    return 1 - (t - CFG.NEBLINA_FIM) / 8;
  }

  function moveBoitata(S, e, dt) {
    const p = S.player, B = S.boitataBody;
    const want = Math.atan2(p.y - e.y, p.x - e.x) + Math.sin(S.t * 1.7) * 0.6;
    let da = want - e.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    e.ang += Math.max(-2.3 * dt, Math.min(2.3 * dt, da));
    if (!e.fase2 && e.hp < e.maxHp / 2) {
      e.fase2 = true; e.chuvaCd = 1.5;
      emit(S, 'banner', { text: 'O Boitatá ficou FURIOSO!', big: true });
      emit(S, 'fase2', { x: e.x, y: e.y });
    }
    if (e.fase2) {                               // chuva de fogo: círculos avisam onde vai cair
      e.chuvaCd -= dt;
      if (e.chuvaCd <= 0) {
        e.chuvaCd = 2.6;
        for (let i = 0; i < 5; i++) {
          const a = S.rng() * TAU, r = i ? 40 + S.rng() * 150 : 0;
          S.chuvas.push({ id: S.nextId++, x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, t: 0, dur: 1.0, r: 42 });
        }
      }
    }
    const sp = ENEMIES.boitata.speed * S.D.chefe * (e.slow > 0 ? 0.6 : 1) * (e.fase2 ? 1.3 : 1);
    e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt;
    e.x = Math.max(S.minX + 20, Math.min(CFG.W - 20, e.x));
    e.y = Math.max(20, Math.min(CFG.H - 20, e.y));
    const last = B.path[0];
    if (!last || dist2(last.x, last.y, e.x, e.y) > 16) { B.path.unshift({ x: e.x, y: e.y }); if (B.path.length > B.segs.length * 6 + 8) B.path.pop(); }
    B.segs.forEach((s, i) => {
      const pt = B.path[Math.min(B.path.length - 1, (i + 1) * 6)];
      if (pt) { s.x = pt.x; s.y = pt.y; }
      s.flash = Math.max(0, s.flash - dt);
    });
    e.spitCd -= dt;
    if (e.spitCd <= 0) {
      e.spitCd = e.fase2 ? 3.0 : 4.2;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + S.t;
        S.eprojs.push({ id: S.nextId++, kind: 'fogo', x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, life: 4, dmg: 12, r: 8 });
      }
      emit(S, 'spit', { x: e.x, y: e.y });
    }
  }

  function spawnBoitata(S) {
    const c = spawnPos(S, 520, 600);
    const head = spawnEnemy(S, 'boitata', c.x, c.y);
    head.ang = Math.atan2(S.player.y - c.y, S.player.x - c.x);
    const segs = [];
    for (let i = 0; i < 14; i++) { const s = spawnEnemy(S, 'seg', c.x, c.y); s.idx = i; segs.push(s); }
    S.boitata = head; S.boss = head; S.boitataBody = { path: [], segs };
    emit(S, 'banner', { text: 'O BOITATÁ ACORDOU!', big: true });
    emit(S, 'boss', { kind: 'boitata' });
  }

  // ---------- armas ----------
  function fireWeapons(S, dt) {
    const p = S.player, A = p.mArea, X = p.extra;
    for (const key in S.weapons) {
      const w = S.weapons[key], W = WEAPONS[key], l = w.lvl;
      if (key === 'reza') continue;
      w.cd -= dt;
      if (w.cd > 0) continue;
      const recarga = () => { w.cd = W.cd(l) * p.mCd; };       // Ritmo do carimbó
      if (key === 'arpao') {
        const bossNear = S.boss && !S.boss.dead && dist2(S.boss.x, S.boss.y, p.x, p.y) < 340 * 340;
        const tgt = bossNear ? S.boss : nearestEnemy(S, p.x, p.y, 520);
        if (!tgt) { w.cd = 0.1; continue; }
        recarga();
        const base = Math.atan2(tgt.y - p.y, tgt.x - p.x), n = W.count(l) + X, abre = l >= 7 ? 0.3 : 0.22;
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * abre;
          S.projs.push({ id: S.nextId++, kind: 'arpao', x: p.x, y: p.y - 6, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: W.dmg(l), pierce: W.pierce(l), life: 1.3, r: 9, hit: new Set(), ang: a, lendario: l >= 7 });
        }
        emit(S, 'shoot', { kind: 'arpao' });
      } else if (key === 'rede') {
        recarga();
        for (let i = 0; i < W.count(l) + X; i++) {
          const tgt = nearestEnemy(S, p.x + (S.rng() - 0.5) * 300, p.y + (S.rng() - 0.5) * 300, 420) || { x: p.x + (S.rng() - 0.5) * 200, y: p.y + (S.rng() - 0.5) * 200 };
          const r = W.r(l) * A, cx = tgt.x, cy = tgt.y;
          S.effects.push({ id: S.nextId++, kind: 'rede', x: cx, y: cy, ox: p.x, oy: p.y, r, life: 0.8, max: 0.8, arrasto: W.puxa(l) });
          emit(S, 'shoot', { kind: 'rede' });
          for (const e of S.enemies) {
            if (e.dead || dist2(e.x, e.y, cx, cy) >= (r + e.r) * (r + e.r)) continue;
            if (W.puxa(l) && !ENEMIES[e.kind].boss && e.kind !== 'seg') { e.x += (cx - e.x) * 0.6; e.y += (cy - e.y) * 0.6; }   // Rede de Arrasto
            hurtEnemy(S, e, W.dmg(l), W.puxa(l)); e.slow = W.slow(l);
          }
        }
      } else if (key === 'tercado') {
        recarga();
        const range = W.range(l) * A;
        if (W.giro(l)) {                         // Terçado Giratório: corta tudo em volta
          S.effects.push({ id: S.nextId++, kind: 'giro', x: p.x, y: p.y - 4, range, life: 0.32, max: 0.32 });
          for (const e of S.enemies) if (!e.dead && dist2(e.x, e.y, p.x, p.y) < (range + e.r) * (range + e.r)) hurtEnemy(S, e, W.dmg(l));
        } else {
          const dirs = W.both(l) ? [p.face, -p.face] : [p.face];
          for (const dir of dirs) {
            S.effects.push({ id: S.nextId++, kind: 'tercado', x: p.x + dir * range * 0.45, y: p.y - 4, dir, range, life: 0.22, max: 0.22 });
            for (const e of S.enemies) {
              if (e.dead) continue;
              const dx = (e.x - p.x) * dir, dy = e.y - p.y;
              if (dx > -10 && dx < range + e.r && Math.abs(dy) < range * 0.75 + e.r) hurtEnemy(S, e, W.dmg(l));
            }
          }
        }
        emit(S, 'shoot', { kind: 'tercado' });
      } else if (key === 'lamparina') {
        recarga();
        S.effects.push({ id: S.nextId++, kind: 'fogo', x: p.x, y: p.y + 6, r: W.r(l) * A, life: W.life(l), max: W.life(l), dps: W.dps(l) });
        emit(S, 'shoot', { kind: 'lamparina' });
      } else if (key === 'boto') {
        recarga();
        for (let i = 0; i < W.count(l) + X; i++) {
          const a = S.rng() * TAU;
          emit(S, 'shoot', { kind: 'boto' });
          S.projs.push({ id: S.nextId++, kind: 'boto', x: p.x, y: p.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, dmg: W.dmg(l), pierce: W.hits(l), life: 4, r: 12, hit: new Set(), ang: a, target: null });
        }
      } else if (key === 'zarabatana') {
        // dardos nos monstros mais perto (um alvo diferente para cada dardo, se der)
        const usados = new Set(), n = W.count(l) + X;
        let atirou = false;
        for (let i = 0; i < n; i++) {
          const tgt = nearestEnemy(S, p.x, p.y, 460, usados) || nearestEnemy(S, p.x, p.y, 460);
          if (!tgt) break;
          usados.add(tgt.id); atirou = true;
          const a = Math.atan2(tgt.y - p.y, tgt.x - p.x) + (S.rng() - 0.5) * 0.08;
          S.projs.push({ id: S.nextId++, kind: 'dardo', x: p.x, y: p.y - 10, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: W.dmg(l), pierce: W.pierce(l), life: 0.9, r: 7, hit: new Set(), ang: a, veneno: W.poison(l), venenoT: W.poisonT(l) });
        }
        if (!atirou) { w.cd = 0.1; continue; }
        recarga();
        emit(S, 'shoot', { kind: 'zarabatana' });
      } else if (key === 'poraque') {
        const primeiro = nearestEnemy(S, p.x, p.y, 380);
        if (!primeiro) { w.cd = 0.1; continue; }
        recarga();
        const atingidos = new Set();
        for (let c = 0; c < W.count(l); c++) {
          let alvo = c === 0 ? primeiro : nearestEnemy(S, p.x + (S.rng() - 0.5) * 200, p.y + (S.rng() - 0.5) * 200, 380, atingidos);
          if (!alvo) break;
          const pts = [{ x: p.x, y: p.y - 14 }];
          for (let k = 0; k < W.jumps(l) && alvo; k++) {
            atingidos.add(alvo.id); pts.push({ x: alvo.x, y: alvo.y - 12 });
            hurtEnemy(S, alvo, W.dmg(l), true); alvo.slow = Math.max(alvo.slow, 0.4);
            alvo = nearestEnemy(S, alvo.x, alvo.y, 150, atingidos);
          }
          S.effects.push({ id: S.nextId++, kind: 'raio', x: p.x, y: p.y, pts, life: 0.22, max: 0.22 });
        }
        emit(S, 'shoot', { kind: 'poraque' });
      } else if (key === 'jaci') {
        // escolhe monstros perto da heroína e cai um raio de luar em cada
        const perto = S.enemies.filter(e => !e.dead && e.kind !== 'seg' && dist2(e.x, e.y, p.x, p.y) < 320 * 320);   // só monstros perto (antes valia a tela toda)
        if (!perto.length) { w.cd = 0.2; continue; }
        recarga();
        const n = W.count(l) + X, r = W.r(l) * A;
        for (let i = 0; i < n; i++) {
          const alvo = perto[Math.floor(S.rng() * perto.length)];
          const x = alvo.x + (S.rng() - 0.5) * 20, y = alvo.y + (S.rng() - 0.5) * 20;
          S.effects.push({ id: S.nextId++, kind: 'jaci', x, y, r, life: 0.55, max: 0.55 });
          for (const e of S.enemies) if (!e.dead && dist2(e.x, e.y, x, y) < (r + e.r) * (r + e.r)) hurtEnemy(S, e, W.dmg(l));
        }
        emit(S, 'shoot', { kind: 'jaci' });
      } else if (key === 'saia') {
        // a dançarina gira: cada giro solta uma onda que cresce em volta dela (acerta cada monstro uma vez)
        recarga();
        const r = W.r(l) * A, n = W.giros(l);
        for (let i = 0; i < n; i++) {
          S.effects.push({ id: S.nextId++, kind: 'saia', x: p.x, y: p.y, raio: 14, r, atraso: i * 0.22, life: 0.42 + i * 0.22, max: 0.42,
            hit: new Set(), dmg: W.dmg(l), emp: W.empurra(l), tonto: W.tonto(l), lendaria: l >= 7 });
        }
        emit(S, 'shoot', { kind: 'saia' });
      } else if (key === 'curupira') {
        recarga();
        const r = W.r(l) * A, emp = W.empurra(l), tonto = W.tonto(l);
        S.effects.push({ id: S.nextId++, kind: 'onda', x: p.x, y: p.y - 6, r, life: 0.42, max: 0.42 });
        for (const e of S.enemies) {
          if (e.dead || dist2(e.x, e.y, p.x, p.y) >= (r + e.r) * (r + e.r)) continue;
          const boss = ENEMIES[e.kind].boss || e.kind === 'seg';
          if (!boss) {
            const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
            const f = e.elite ? 0.35 : 1;
            e.x = Math.max(S.minX + 6, Math.min(CFG.W - 6, e.x + dx / d * emp * f));
            e.y = Math.max(6, Math.min(CFG.H - 6, e.y + dy / d * emp * f));
            if (tonto) e.tonto = tonto * f;
          }
          hurtEnemy(S, e, W.dmg(l), true);
        }
        emit(S, 'shoot', { kind: 'curupira' });
      }
    }
  }

  function updateOrbs(S, dt) {
    const w = S.weapons.reza;
    S.orbs.length = 0;
    if (!w) return;
    const W = WEAPONS.reza, p = S.player, n = W.count(w.lvl), R = W.radius(w.lvl) * p.mArea;
    S.orbAngle += dt * 3.1;
    if (w.lvl >= 7) p.hp = Math.min(p.maxHp, p.hp + dt);      // Ladainha: cura 1 de vida por segundo
    for (let i = 0; i < n; i++) {
      const a = S.orbAngle + (i / n) * TAU;
      S.orbs.push({ id: 'orb' + i, x: p.x + Math.cos(a) * R, y: p.y - 6 + Math.sin(a) * R });
    }
    for (const e of S.enemies) {
      if (e.dead) continue;
      e.orbCd = Math.max(0, (e.orbCd || 0) - dt);
      if (e.orbCd > 0) continue;
      for (const o of S.orbs) {
        if (dist2(o.x, o.y, e.x, e.y) < (10 + e.r) * (10 + e.r)) {
          hurtEnemy(S, e, W.dmg(w.lvl) * (e.kind === 'visagem' ? 2 : 1)); e.orbCd = 0.45; break;
        }
      }
    }
  }

  function updateProjs(S, dt) {
    for (const pr of S.projs) {
      pr.life -= dt;
      if (pr.kind === 'boto') {
        if (!pr.target || pr.target.dead || pr.hit.has(pr.target.id)) pr.target = (S.boss && !S.boss.dead && !pr.hit.has(S.boss.id) && dist2(S.boss.x, S.boss.y, pr.x, pr.y) < 450 * 450) ? S.boss : nearestEnemy(S, pr.x, pr.y, 400, pr.hit);
        if (pr.target) {
          const want = Math.atan2(pr.target.y - pr.y, pr.target.x - pr.x);
          let da = want - pr.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
          pr.ang += Math.max(-8 * dt, Math.min(8 * dt, da));
        }
        pr.vx = Math.cos(pr.ang) * 360; pr.vy = Math.sin(pr.ang) * 360;
      }
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      for (const e of S.enemies) {
        // o arpão lendário atravessa tudo, mas acerta o Boitatá (cabeça + corpo) só uma vez
        const hid = pr.lendario && e.kind === 'seg' && S.boitata ? S.boitata.id : e.id;
        if (e.dead || pr.hit.has(hid)) continue;
        if (dist2(pr.x, pr.y, e.x, e.y) < (pr.r + e.r) * (pr.r + e.r)) {
          pr.hit.add(hid);
          if (pr.veneno) { e.poison = Math.max(e.poison || 0, pr.venenoT); e.poisonDps = Math.max(e.poisonDps || 0, pr.veneno); }
          hurtEnemy(S, e, pr.dmg); pr.pierce--;
          if (pr.pierce <= 0) { pr.life = 0; break; }
        }
      }
    }
    S.projs = S.projs.filter(pr => pr.life > 0);

    const p = S.player;
    for (const f of S.eprojs) {
      if (f.kind === 'veneno') {
        f.t += dt; const u = Math.min(1, f.t / f.dur);
        f.x = f.x0 + (f.tx - f.x0) * u; f.y = f.y0 + (f.ty - f.y0) * u; f.h = Math.sin(u * Math.PI) * 70;
        if (u >= 1) { f.life = 0; if (S.pocas.length >= 10) S.pocas.shift();
          S.pocas.push({ id: S.nextId++, x: f.tx, y: f.ty, r: 38, life: 4, max: 4 }); emit(S, 'poca', { x: f.tx, y: f.ty }); }
        continue;
      }
      f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (dist2(f.x, f.y, p.x, p.y) < (f.r + 10) * (f.r + 10)) { hurtPlayer(S, f.dmg); f.life = 0; emit(S, f.kind === 'castanha' || f.kind === 'tronco' ? 'pancada' : 'explode', { x: f.x, y: f.y }); }
    }
    S.eprojs = S.eprojs.filter(f => f.life > 0);
    // poças de veneno somem com o tempo
    for (const q of S.pocas) q.life -= dt;
    S.pocas = S.pocas.filter(q => q.life > 0);
    // chuva de fogo: cai depois do aviso
    for (const c of S.chuvas) {
      c.t += dt;
      if (c.t >= c.dur) { c.done = true; if (dist2(c.x, c.y, p.x, p.y) < (c.r + 8) * (c.r + 8)) hurtPlayer(S, 16); emit(S, 'fogo_cai', { x: c.x, y: c.y }); }
    }
    S.chuvas = S.chuvas.filter(c => !c.done);
    // ondas do pisão do Mapinguari: machucam quem está na borda da onda
    for (const o of S.ondas) {
      o.r += o.v * dt;
      if (!o.hit && o.r > 0) { const d = Math.sqrt(dist2(o.x, o.y, p.x, p.y)); if (Math.abs(d - o.r) < 22) { o.hit = true; hurtPlayer(S, o.dmg); } }
    }
    S.ondas = S.ondas.filter(o => o.r < o.max);
  }

  function updateEffects(S, dt) {
    const p = S.player;
    for (const ef of S.effects) {
      ef.life -= dt;
      if (ef.kind === 'saia') {
        if (ef.atraso > 0) { ef.atraso -= dt; continue; }
        ef.x = p.x; ef.y = p.y;                      // a onda acompanha a dançarina
        ef.raio = Math.min(ef.r, ef.raio + ef.r / 0.34 * dt);
        for (const e of S.enemies) {
          if (e.dead || ef.hit.has(e.id) || e.sumindo > 0) continue;
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
          if (d > ef.raio + e.r) continue;
          ef.hit.add(e.id);
          if (!ENEMIES[e.kind].boss && e.kind !== 'seg' && !(e.estouro > 0)) {
            const f = e.elite ? 0.4 : 1;
            e.x = Math.max(S.minX + 6, Math.min(CFG.W - 6, e.x + dx / d * ef.emp * f));
            e.y = Math.max(6, Math.min(CFG.H - 6, e.y + dy / d * ef.emp * f));
            if (ef.tonto) e.tonto = ef.tonto * f;
          }
          hurtEnemy(S, e, ef.dmg, true);
        }
        continue;
      }
      if (ef.kind === 'fogo') {
        for (const e of S.enemies) {
          if (e.dead) continue;
          if (dist2(e.x, e.y, ef.x, ef.y) < (ef.r + e.r * 0.5) * (ef.r + e.r * 0.5)) {
            e.fireAcc = (e.fireAcc || 0) + ef.dps * dt;
            if (e.fireAcc >= 4) { hurtEnemy(S, e, e.fireAcc, true); e.fireAcc = 0; }
          }
        }
      }
    }
    S.effects = S.effects.filter(ef => ef.life > 0);
  }

  // ---------- jogadora ----------
  function hurtPlayer(S, dmg) {
    const p = S.player;
    if (p.inv > 0 || S.state !== 'play') return;
    if (p.esquiva && S.rng() < p.esquiva) { p.inv = 0.3; emit(S, 'esquiva', { x: p.x, y: p.y }); return; }   // Figa de guiné
    dmg = Math.max(1, Math.round(dmg * p.mDefesa));           // Escama de pirarucu
    p.hp -= dmg; p.inv = 0.5;
    emit(S, 'hurt', { dmg });
    if (p.hp < p.maxHp / 2 && S.t < 180) S.stats.abaixoMetade = true;
    if (p.hp <= 0 && p.reviver > 0) {                // Bênção da avó: levanta uma vez e afasta os monstros
      p.reviver--; p.hp = Math.round(p.maxHp / 2); p.inv = 2.5;
      for (const e of S.enemies) {
        if (e.dead || ENEMIES[e.kind].boss || e.kind === 'seg') continue;
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < 220) { e.x = Math.max(S.minX + 6, Math.min(CFG.W - 6, e.x + dx / d * (220 - d))); e.y = Math.max(6, Math.min(CFG.H - 6, e.y + dy / d * (220 - d))); }
      }
      emit(S, 'reviveu', {}); emit(S, 'banner', { text: 'A bênção da avó te levantou!', big: true });
      return;
    }
    if (p.hp <= 0) { p.hp = 0; S.state = 'dead'; emit(S, 'dead', {}); }
  }

  function updatePlayer(S, input, dt) {
    const p = S.player;
    let dx = input.dx || 0, dy = input.dy || 0;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    p.inWater = p.x < S.floodX;
    p.naPoca = S.pocas.some(q => dist2(q.x, q.y, p.x, p.y) < q.r * q.r);
    if (p.naPoca) hurtPlayer(S, 4);
    p.lento = Math.max(0, (p.lento || 0) - dt);       // rugido do Mapinguari
    p.reza = Math.max(0, (p.reza || 0) - dt);
    if (p.curaT > 0) { p.curaT -= dt; p.hp = Math.min(p.maxHp, p.hp + 9 * dt); }   // banho de cheiro
    if (S.feitico && S.feitico.cd > 0) S.feitico.cd = Math.max(0, S.feitico.cd - dt);
    const sp = CFG.PLAYER_SPEED * p.speedMul * (p.inWater ? 0.55 : 1) * (p.naPoca ? 0.7 : 1) * (p.lento > 0 ? 0.65 : 1);
    p.x += dx * sp * dt; p.y += dy * sp * dt;
    p.x = Math.max(S.minX + 22, Math.min(CFG.W - 24, p.x));
    p.y = Math.max(28, Math.min(CFG.H - 24, p.y));
    if (Math.abs(dx) > 0.1) p.face = dx > 0 ? 1 : -1;
    p.moving = l > 0.1;
    p.inv = Math.max(0, p.inv - dt);

    for (const e of S.enemies) {
      if (e.dead || e.sumindo > 0) continue;
      if (dist2(e.x, e.y, p.x, p.y) < (e.r + 9) * (e.r + 9)) { hurtPlayer(S, ENEMIES[e.kind].dmg * (e.elite ? 1.5 : 1)); break; }
    }

    const pr = p.pickup;
    for (const g of S.gems) {
      const d2 = dist2(g.x, g.y, p.x, p.y);
      const rr = g.special ? 46 : pr;
      if (!g.pull && d2 < rr * rr) g.pull = true;
      if (g.pull) {
        const d = Math.sqrt(d2) || 1, v = 420 * dt;
        if (d < 14) { g.got = true; collect(S, g); continue; }
        g.x += (p.x - g.x) / d * Math.min(v, d); g.y += (p.y - g.y) / d * Math.min(v, d);
      }
    }
    S.gems = S.gems.filter(g => !g.got);
  }

  function collect(S, g) {
    const p = S.player;
    if (g.special === 'bau') {
      p.hp = Math.min(p.maxHp, p.hp + 40); S.pending += 2;
      emit(S, 'banner', { text: 'Baú da Matinta: +2 níveis!' });
      emit(S, 'item', { kind: 'bau' });
      return;
    }
    if (g.special === 'tacaca') {
      p.hp = Math.min(p.maxHp, p.hp + 35);
      S.tacacasPegos = (S.tacacasPegos || 0) + 1;
      emit(S, 'banner', { text: 'Tacacá quentinho: +35 de vida!' });
      emit(S, 'item', { kind: 'tacaca' });
      return;
    }
    if (g.special === 'muiraquita') {
      for (const o of S.gems) if (!o.special) o.pull = true;
      emit(S, 'banner', { text: 'Muiraquitã! Todas as almas vieram até você.' });
      emit(S, 'item', { kind: 'muiraquita' });
      return;
    }
    if (g.moeda) { S.moedas += g.moeda; emit(S, 'moeda', { n: g.moeda }); return; }
    p.xp += g.v;
    emit(S, 'gem', {});
    while (p.xp >= p.next) {
      p.xp -= p.next; p.level++;
      p.next = Math.round(4 + p.level * 2.5 + p.level * p.level * 0.35);
      S.pending++;
    }
  }

  // ---------- subir de nível ----------
  function nomeArma(k, w) { const W = WEAPONS[k]; return w && w.lvl > W.max && W.evo ? W.evo.name : W.name; }

  function makeOffer(S) {
    const opts = [], evos = [];
    const owned = Object.keys(S.weapons).length;
    for (const k in WEAPONS) {
      const W = WEAPONS[k], w = S.weapons[k];
      if (W.so && W.so !== S.heroi) continue;      // arma exclusiva de uma heroína
      if (!w) { if (owned < MAX_ARMAS) opts.push({ kind: 'weapon', key: k, lvl: 1, title: W.name, text: W.desc, tag: 'NOVA' }); }
      else if (w.lvl < W.max) {
        let text = W.up[w.lvl + 1];
        if (w.lvl + 1 === W.max && W.evo) text += '. Depois evolui com ' + PASSIVES[W.evo.passive].name + '.';
        opts.push({ kind: 'weapon', key: k, lvl: w.lvl + 1, title: W.name, text, tag: 'Nv ' + (w.lvl + 1) });
      } else if (w.lvl === W.max && W.evo && S.passives[W.evo.passive]) {
        // evolução: arma no nível máximo + a bênção certa
        evos.push({ kind: 'evo', key: k, lvl: W.max + 1, title: W.evo.name, text: W.evo.text, tag: 'LENDÁRIA' });
      }
    }
    for (const k in PASSIVES) {
      const P = PASSIVES[k], l = S.passives[k] || 0;
      if (l >= P.max) continue;
      // avisa se essa bênção ajuda a evoluir uma arma que a Pescadora já tem
      const par = Object.keys(S.weapons).find(a => WEAPONS[a].evo && WEAPONS[a].evo.passive === k && S.weapons[a].lvl <= WEAPONS[a].max);
      opts.push({ kind: 'passive', key: k, lvl: l + 1, title: P.name, text: P.text + (par && !l ? '. Evolui: ' + WEAPONS[par].name + '.' : ''), tag: 'Nv ' + (l + 1) });
    }
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(S.rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const pick = evos.slice(0, 1).concat(opts.slice(0, 3));     // a evolução vem como uma 4ª opção, em destaque
    if (!pick.length) pick.push({ kind: 'cura', key: 'acai', title: 'Tigela de açaí', text: 'Cura 40 de vida', tag: '' });
    return pick;
  }

  function choose(S, i) {
    if (S.state !== 'levelup' || !S.offer || !S.offer[i]) return;
    const o = S.offer[i], p = S.player;
    if (o.kind === 'weapon' || o.kind === 'evo') {
      if (!S.weapons[o.key]) S.weapons[o.key] = { lvl: 1, cd: 0.3 };
      else S.weapons[o.key].lvl++;
      if (o.kind === 'evo') emit(S, 'evolucao', { key: o.key, name: o.title });
    } else if (o.kind === 'passive') {
      S.passives[o.key] = (S.passives[o.key] || 0) + 1;
      if (o.key === 'vida') { p.maxHp += 20; p.hp = Math.min(p.maxHp, p.hp + 20); }
      if (o.key === 'veloz') p.speedMul += 0.08;
      if (o.key === 'ima') p.pickup *= 1.35;
      if (o.key === 'forca') p.mDano += 0.1;
      if (o.key === 'ritmo') p.mCd *= 0.93;
      if (o.key === 'cuia') p.mArea += 0.12;
      if (o.key === 'escama') p.mDefesa -= 0.08;
      if (o.key === 'sorte') p.extra += 1;
    } else p.hp = Math.min(p.maxHp, p.hp + 40);
    S.pending--; S.offer = null; S.state = 'play';
  }

  // ---------- passo principal ----------
  function update(S, input, dt) {
    S.events.length = 0;
    if (S.state === 'play' && S.pending > 0) { S.state = 'levelup'; S.offer = makeOffer(S); emit(S, 'levelup', {}); }
    if (S.state !== 'play') return S;
    dt = Math.min(dt, 0.05);
    S.t += dt;

    if (S.fase === 1) {                // Beira do Rio: Matinta, pororoca e Boitatá
      if (!S.flags.matinta && S.t >= CFG.MATINTA_T) {
        S.flags.matinta = true;
        const c = spawnPos(S, 420, 480);
        S.boss = spawnEnemy(S, 'matinta', c.x, c.y);
        emit(S, 'banner', { text: 'Um assobio na mata... é a MATINTA PERERA!', big: true });
        emit(S, 'boss', { kind: 'matinta' });
      }
      if (!S.flags.warn && S.t >= CFG.FLOOD_WARN) { S.flags.warn = true; emit(S, 'banner', { text: 'O rio está roncando... A POROROCA VEM AÍ!', big: true }); emit(S, 'aviso', {}); }
      if (!S.flags.flood && S.t >= CFG.FLOOD_START) { S.flags.flood = true; emit(S, 'pororoca', {}); }
      if (!S.flags.boitata && S.t >= CFG.BOITATA_T) { S.flags.boitata = true; spawnBoitata(S); }
      S.floodX = floodXAt(S.t);
    } else {                           // Mata Fechada: estouro de queixadas, neblina e Mapinguari
      if (!S.flags.estouroAviso && S.t >= CFG.ESTOURO_T - 4) {
        S.flags.estouroAviso = true; S.ladoEstouro = S.rng() < 0.5 ? -1 : 1;
        emit(S, 'banner', { text: 'O chão está tremendo... ESTOURO DE QUEIXADAS!', big: true }); emit(S, 'aviso', { lado: S.ladoEstouro });
      }
      if (!S.flags.estouro1 && S.t >= CFG.ESTOURO_T) { S.flags.estouro1 = true; estouroDeQueixadas(S, S.ladoEstouro); }
      if (!S.flags.estouro2 && S.t >= CFG.ESTOURO_T + 3.5) { S.flags.estouro2 = true; estouroDeQueixadas(S, -S.ladoEstouro); }
      if (!S.flags.matinta && S.t >= CFG.MATINTA2_T) {
        S.flags.matinta = true;
        const c = spawnPos(S, 420, 480);
        S.boss = spawnEnemy(S, 'matinta', c.x, c.y);
        emit(S, 'banner', { text: 'Um assobio no meio da mata... a MATINTA PERERA voltou!', big: true });
        emit(S, 'boss', { kind: 'matinta' });
      }
      const nb = neblinaAt(S.t);
      if (nb > 0 && !S.flags.neblina) { S.flags.neblina = true; emit(S, 'banner', { text: 'A neblina está fechando a mata...', big: true }); emit(S, 'neblina', {}); }
      S.neblina = nb;
      if (!S.flags.mapinguari && S.t >= CFG.MAPINGUARI_T) { S.flags.mapinguari = true; spawnMapinguari(S); }
    }
    if (S.semFim != null && S.t >= S.proxSemFim) {   // modo sem fim: a cada 75 s a Matinta volta, mais forte
      S.proxSemFim = S.t + 75;
      if (!S.boss) {
        const c = spawnPos(S, 420, 480);
        S.boss = spawnEnemy(S, 'matinta', c.x, c.y);
        emit(S, 'banner', { text: 'A Matinta voltou, mais brava!', big: true }); emit(S, 'boss', { kind: 'matinta' });
      }
    }
    S.itemCd -= dt;
    if (S.itemCd <= 0) {           // a mata deixa um presente de tempos em tempos
      S.itemCd = 75;
      const c = spawnPos(S, 380, 560);
      dropSpecial(S, c.x, c.y, S.itemN++ % 2 === 0 ? 'tacaca' : 'muiraquita');
      emit(S, 'banner', { text: S.itemN % 2 ? 'Tem um tacacá na mata! Siga a seta.' : 'Um muiraquitã brilhou na mata! Siga a seta.' });
    }
    S.whistle = Math.max(0, S.whistle - dt);
    S.piscaGlobal = (S.piscaGlobal || 0) - dt;
    S.arremessoGlobal = (S.arremessoGlobal || 0) - dt;

    updatePlayer(S, input, dt);
    if (S.state !== 'play') return S;
    spawner(S, dt);
    updateEnemies(S, dt);
    fireWeapons(S, dt);
    updateOrbs(S, dt);
    updateProjs(S, dt);
    updateEffects(S, dt);
    S.enemies = S.enemies.filter(e => !e.dead);

    if (S.winTimer > 0) { S.winTimer -= dt; if (S.winTimer <= 0 && S.state === 'play') { S.state = 'win'; emit(S, 'win', {}); } }
    return S;
  }

  // depois de vencer: a noite continua, cada vez mais pesada, até a heroína cair
  function continuarSemFim(S) {
    if (S.state !== 'win') return false;
    S.state = 'play'; S.winTimer = -1; S.semFim = S.t; S.proxSemFim = S.t + 45;
    emit(S, 'banner', { text: 'A mata não dorme... aguente o quanto puder!', big: true });
    return true;
  }
  function moedasDaPartida(S) { return Math.round(S.moedas * (1 + 0.2 * ((S.bonus && S.bonus.cofre) || 0)) * ((S.D && S.D.moedas) || 1)); }

  const API = { continuarSemFim, VILA, DIFICULDADES, FASES, HEROIS, EQUIPS, FEITICOS, usarFeitico, moedasDaPartida, CFG, ENEMIES, WEAPONS, PASSIVES, MAX_ARMAS, createGame, update, choose, floodXAt, neblinaAt, nomeArma };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.LM = API;
})(typeof window !== 'undefined' ? window : globalThis);
