// Lendas da Mata — parte visual (Phaser 3). A regra do jogo fica em logic.js.
(function () {
  'use strict';
  const { CFG, WEAPONS } = LM;
  const { PAL, ART } = LMART;
  const PX = 3;                               // cada pixel da arte provisória = 3px
  const FONT = '"Pixelify Sans", monospace';
  const TXT = (size, color) => ({ fontFamily: FONT, fontSize: size + 'px', color: color || '#ffffff', stroke: '#0b0814', strokeThickness: Math.max(3, size / 5) });

  // Se você colocar PNGs do SpriteCook em assets/ e listar aqui (no index.html), eles substituem a arte provisória.
  const PNG = window.LM_ASSETS || {};
  const SOM = () => window.LMSom;                // som feito no código (audio.js)
  // progresso da Vila guardado no navegador (moedas e melhorias)
  function carregarVila() {
    try { const v = JSON.parse(localStorage.getItem('lm_vila') || 'null'); if (v && typeof v.moedas === 'number') return Object.assign({ nivel: {} }, v); } catch (e) {}
    return { moedas: 0, nivel: {} };
  }
  function salvarVila(v) { try { localStorage.setItem('lm_vila', JSON.stringify(v)); } catch (e) {} }
  // código de progresso: LM1-<dados em base64>-<conferência>, para levar moedas e compras do app para o Claude e vice-versa
  function somaCodigo(t) { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1679616; return h.toString(36).toUpperCase().padStart(4, '0'); }
  function gerarCodigo(v, e) {
    const b = btoa(unescape(encodeURIComponent(JSON.stringify({ v, e }))));
    return 'LM1-' + b + '-' + somaCodigo(b);
  }
  function lerCodigo(txt) {
    const m = String(txt || '').replace(/\s+/g, '').match(/^LM1-([A-Za-z0-9+/=]+)-([0-9A-Z]{4})$/);
    if (!m || somaCodigo(m[1]) !== m[2]) return null;
    try { const d = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return d && d.v && typeof d.v.moedas === 'number' ? d : null; } catch (x) { return null; }
  }
  window.LM_CODIGO = { gerarCodigo, lerCodigo };
  // a Fase 2 abre depois de vencer a Beira do Rio (quem já tinha bastante progresso antes dessa regra também entra)
  function fase2Liberada(v) {
    const niveis = Object.values(v.nivel || {}).reduce((a, b) => a + b, 0);
    return !!(v.venceu && v.venceu[1]) || v.moedas >= 300 || niveis >= 4;
  }
  function heroiLiberado(v, k) { const H = LM.HEROIS[k]; return !!H && (!H.preco || !!(v.herois && v.herois[k])); }
  function carregarEscolha() {
    let e = {};
    try { e = JSON.parse(localStorage.getItem('lm_escolha') || '{}') || {}; } catch (x) {}
    return { fase: LM.FASES[e.fase] ? e.fase : 1, heroi: LM.HEROIS[e.heroi] ? e.heroi : 'pescadora', dif: LM.DIFICULDADES[e.dif] ? e.dif : 'normal' };
  }
  function salvarEscolha(e) { try { localStorage.setItem('lm_escolha', JSON.stringify(e)); } catch (x) {} }
  // conquistas: cada uma paga moedas uma vez só (guardadas em lm_vila.conq)
  const CONQUISTAS = [
    { k: 'rio', nome: 'Primeira noite', texto: 'Vença a Beira do Rio', moedas: 50 },
    { k: 'mata', nome: 'Coração da mata', texto: 'Vença a Mata Fechada', moedas: 80 },
    { k: 'raiz', nome: 'Pescadora raiz', texto: 'Vença a Beira do Rio com a Pescadora sem usar feitiço', moedas: 80 },
    { k: 'danca', nome: 'Dança na mata', texto: 'Vença a Mata Fechada com a Dançarina', moedas: 120 },
    { k: 'brava', nome: 'Noite Brava', texto: 'Vença qualquer fase na dificuldade Brava', moedas: 150 },
    { k: 'bravas2', nome: 'Lenda da região', texto: 'Vença as duas fases na Brava', moedas: 300 },
    { k: 'matinta', nome: 'Bruxa ligeira', texto: 'Derrote a Matinta em até 30 s depois que ela aparece', moedas: 80 },
    { k: 'intocavel', nome: 'Couro grosso', texto: 'Chegue a 3:00 sem ficar com menos da metade da vida', moedas: 100 },
    { k: 'abates', nome: 'Mil na conta', texto: 'Derrote 1000 monstros numa noite', moedas: 60 },
    { k: 'nivel', nome: 'Bênção cheia', texto: 'Chegue ao nível 30 numa noite', moedas: 60 },
    { k: 'lendaria', nome: 'Arma lendária', texto: 'Faça uma arma virar lendária', moedas: 50 },
    { k: 'lendarias2', nome: 'Arsenal da mata', texto: 'Tenha duas armas lendárias na mesma noite', moedas: 120 },
    { k: 'semfim', nome: 'A mata não dorme', texto: 'Aguente 3 minutos no modo sem fim', moedas: 150 },
    { k: 'fregues', nome: 'Freguês da vila', texto: 'Compre 10 coisas na Vila', moedas: 50 },
  ];
  // o que já está cumprido (S = partida atual, ou null fora dela)
  function conquistasFeitas(v, S) {
    const ok = {};
    const compras = Object.values(v.nivel || {}).reduce((a, b) => a + b, 0) + Object.keys(v.itens || {}).length + Object.keys(v.herois || {}).length;
    if (compras >= 10) ok.fregues = true;
    if (v.bravas && v.bravas[1] && v.bravas[2]) ok.bravas2 = true;
    if (!S) return ok;
    const venceu = S.state === 'win' || S.semFim != null;
    if (venceu && S.fase === 1) ok.rio = true;
    if (venceu && S.fase === 2) ok.mata = true;
    if (venceu && S.fase === 1 && S.heroi === 'pescadora' && S.stats.feiticos === 0) ok.raiz = true;
    if (venceu && S.fase === 2 && S.heroi === 'dancarina') ok.danca = true;
    if (venceu && S.dif === 'brava') ok.brava = true;
    if (S.stats.matintaRapida) ok.matinta = true;
    if (S.t >= 180 && !S.stats.abaixoMetade) ok.intocavel = true;
    if (S.kills >= 1000) ok.abates = true;
    if (S.player.level >= 30) ok.nivel = true;
    const lend = Object.entries(S.weapons).filter(([k, w]) => w.lvl > LM.WEAPONS[k].max).length;
    if (lend >= 1) ok.lendaria = true;
    if (lend >= 2) ok.lendarias2 = true;
    if (S.semFim != null && S.t - S.semFim >= 180) ok.semfim = true;
    return ok;
  }
  const NOME_CHEFE = { matinta: 'Matinta Perera', boitata: 'Boitatá', mapinguari: 'Mapinguari' };
  function faseLiberada(v, f) { return f === 1 || (f === 2 && fase2Liberada(v)); }
  // moradores da Vila desenhados em pixel (a Benzedeira vem do SpriteCook)
  const NPC_PIX = {"ferreiro": [".....kkkkkk.....", ".....khhhhk.....", ".....kssssk.....", ".....kksskk.....", ".....khhhhk.....", ".....kssssk.....", "......kssk......", "....kwwbbwwk....", "...kwwwbbwwwk...", "..kswwbbbbwwsk..", "..kswbbbbbbwsk..", "..ks.bbbbbb.sk..", "..ks.bbbbbb.sGG.", "..kk.bbbbbb.kGGk", ".....bbbbbb..b..", ".....kbbbbk..b..", ".....knnnnk..b..", ".....knnnnk.....", ".....knkknk.....", ".....kn..nk.....", ".....kn..nk.....", ".....kB..Bk.....", "....kBB..BBk....", "....kkk..kkk...."], "costureira": ["......kkkk......", ".....khhhhk.....", ".....khhhhk.....", ".....kssssk.....", ".....kksskk.....", ".....ksrrsk.....", "......kssk......", "....kppppppk....", "...kppwwwwppk...", "..ksppppppppsk..", "..ksppppppppsk..", "..ks.pppppp.sk..", "..kyyyyyyyyyyk..", "....kppppppppk..", "...kppPPppPPpk..", "...kpppppppppk..", "..kppPPppPPpppk.", "..kpppppppppppk.", "..kkkkkkkkkkkkk.", ".....ks..sk.....", ".....ks..sk.....", ".....ks..sk.....", "....kSs..sSk....", "....kkk..kkk...."], "erveira": [".....kkkkkk.....", "....keeyeeek....", "....keeeeeek....", ".....kssssk.....", ".....kksskk.....", ".....kssssk.....", "......kssk......", "....kyyyyyyk....", "...kyyyeeyyyk...", "..ksyyeeeeyysk..", "..ksyeeeeeeysk..", "..ks.eeEEee.sk..", "..ks.eeeeee.kEk.", "..kk.eEeeEe.kEEk", ".....eeeeee.kEEk", ".....keeeeek.kkk", "....kuuuuuuuk...", "....kuuuuuuuk...", "...kuuUuuUuuuk..", "...kkkkkkkkkkk..", ".....ks..sk.....", ".....ks..sk.....", "....kSs..sSk....", "....kkk..kkk...."]};
  const NPC_COR = { k: '#1a1210', s: '#a8683c', S: '#7e4a28', h: '#2a1a14', w: '#f0ece0', W: '#c8c0b0', b: '#7a4a22', B: '#4a2a14', g: '#a0a8b0', G: '#606870',
    p: '#e05a8a', P: '#a83a64', y: '#f0c83a', r: '#d8343a', e: '#3aa050', E: '#24703a', u: '#3a6ad8', U: '#2a4aa0', n: '#4a3a2a' };
  // barracas: quem atende, o que vende e o que fala
  const LOJAS = {
    ferreiro:   { nome: 'Ferreiro', quem: 'Seu Dico', cor: 0xb0502a, sub: 'Força e canoa', fala: 'Arpão afiado e canoa calafetada. Vai querer o quê?', balcao: ['arpao', 'ic_pes'], itens: [['vila', 'dano'], ['vila', 'veloz']] },
    costureira: { nome: 'Costureira', quem: 'Dona Socorro', cor: 0xd0407a, sub: 'Roupas e a Dançarina', fala: 'Roupa boa protege na mata. E a saia da dançarina fui eu que costurei!', balcao: ['ic_saia', 'ic_escama'], itens: [['vila', 'vida'], ['roupa', 'camisa'], ['roupa', 'chapeu'], ['roupa', 'gibao'], ['heroi', 'dancarina']] },
    erveira:    { nome: 'Erveira', quem: 'Dona Zefa', cor: 0x3aa060, sub: 'Feitiços e ervas', fala: 'Tenho erva pra tudo. Escolha um feitiço pra levar na noite.', balcao: ['ic_cuia', 'ic_ima'], itens: [['vila', 'ima'], ['feitico', 'banho'], ['feitico', 'defumacao'], ['feitico', 'reza']] },
    benzedeira: { nome: 'Benzedeira', quem: 'Vó Benedita', cor: 0xd8b040, sub: 'Amuletos e bênçãos', fala: 'Deus te abençoe, minha filha. Leva um amuleto, que a mata é perigosa.', balcao: ['luz', 'muiraquita'], itens: [['vila', 'reviver'], ['vila', 'cofre'], ['amuleto', 'jade'], ['amuleto', 'dente'], ['amuleto', 'figa']] },
  };
  const ICONES_ITEM = { camisa: 'ic_coracao', chapeu: 'ic_escama', gibao: 'ic_escama', jade: 'muiraquita', dente: 'ic_forca', figa: 'ic_ritmo', banho: 'ic_cuia', defumacao: 'ic_curupira', reza: 'luz' };
  // quantos efeitos de cada tipo podem estar na tela ao mesmo tempo (o modo leve usa 40% disso)
  const FX_LIMITE = { abate: 24, explosao: 14 };
  const ICONES_VILA = { vida: 'ic_coracao', dano: 'arpao', veloz: 'ic_pes', ima: 'ic_ima', cofre: 'ic_cuia', reviver: 'luz' };

  const SONS = { arpao: 'arpao', tercado: 'tercado', rede: 'rede', boto: 'boto', lamparina: 'lamparina', zarabatana: 'zarabatana', poraque: 'poraque', jaci: 'jaci', curupira: 'curupira', saia: 'saia' };
  // ícone de cada arma e bênção nos cartões de nível
  const ICONES = { arpao: 'arpao', rede: 'ic_rede', tercado: 'ic_tercado', reza: 'luz', lamparina: 'fogo', boto: 'boto', zarabatana: 'ic_zarabatana', poraque: 'ic_poraque', jaci: 'ic_jaci', curupira: 'ic_curupira', saia: 'ic_saia',
    vida: 'ic_coracao', veloz: 'ic_pes', ima: 'ic_ima', forca: 'ic_forca', ritmo: 'ic_ritmo', cuia: 'ic_cuia', escama: 'ic_escama', sorte: 'muiraquita', acai: 'tacaca' };

  class Jogo extends Phaser.Scene {
    constructor() { super('jogo'); }

    preload() {
      for (const k in PNG) this.load.image('png_' + k, PNG[k]);
    }

    create() {
      this.makeTextures();
      this.makeSheets();
      this.vila = carregarVila();
      this.escolha = carregarEscolha();
      this.S = LM.createGame(undefined, this.vila.nivel, this.opcoesPartida());
      this.hk = this.sheets[this.S.heroi + '_parada'] ? this.S.heroi : 'pescadora';   // de quem são as animações
      this.moedasDadas = 0; this.dicasVistas = {}; this.dicaObjs = null; this.proxConq = 0;
      this.plLock = null; this.endAt = 0;
      this.rastros = null; this.escudo = null;      // desenhos da partida anterior: foram apagados junto com ela e precisam nascer de novo
      this.mode = 'start';
      this.paused = false;
      this.maps = { e: new Map(), p: new Map(), f: new Map(), x: new Map(), g: new Map(), o: new Map(), q: new Map() };
      this.estoque = {};        // sprites guardados para reaproveitar (monstros, almas, projéteis)
      this.fxPools = {};        // efeitos animados reaproveitados
      this.fxVivos = [];        // efeitos com tempo de vida (raio do poraquê)
      this._seen = new Set();

      this.worldL = this.add.layer();
      this.uiL = this.add.layer();
      const cam = this.cameras.main;
      cam.setBounds(0, 0, CFG.W, CFG.H).setBackgroundColor('#0b1a14').setRoundPixels(true);
      this.uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
      cam.ignore(this.uiL);
      this.uiCam.ignore(this.worldL);

      if (cam.postFX && cam.postFX.clear) cam.postFX.clear();
      this.hitstopAte = 0; this.nivelAt = 0; this.poeiraT = 0;
      this.buildWorld();
      this.makeParticles();
      this.buildUI();
      this.setupInput();
      this.scale.on('resize', this.layout, this);
      this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
      this.layout();
      this.showStart();
      if (window.__lmAbrirVila) { window.__lmAbrirVila = false; this.abrirVila(); }
      if (window.__lmComecar) { window.__lmComecar = false; this.startPlay(); }      // veio do cartão da fase: já começa
    }

    // ---------- texturas ----------
    makeTextures() {
      const gen = (key, rows, px) => {
        if (this.textures.exists(key)) return;
        const w = Math.max(...rows.map(r => r.length));
        this.textures.generate(key, { data: rows.map(r => r.padEnd(w, '.')), pixelWidth: px || PX, palette: PAL });
      };
      for (const k in ART) gen(k, ART[k], k === 'chao' || k === 'agua' ? 4 : PX);

      const g = this.make.graphics({ x: 0, y: 0, add: false });
      if (!this.textures.exists('rede')) {
        g.clear(); g.lineStyle(3, 0xe9e2c8, 0.95); g.strokeCircle(64, 64, 60);
        g.lineStyle(2, 0xd8cfae, 0.8);
        for (let k = -60; k <= 60; k += 12) {
          const h = Math.sqrt(Math.max(0, 60 * 60 - k * k));
          g.lineBetween(64 + k, 64 - h, 64 + k, 64 + h); g.lineBetween(64 - h, 64 + k, 64 + h, 64 + k);
        }
        g.generateTexture('rede', 128, 128);
      }
      if (!this.textures.exists('golpe')) {
        g.clear(); g.lineStyle(12, 0xeaf6ff, 0.95); g.beginPath(); g.arc(8, 64, 62, -1.05, 1.05); g.strokePath();
        g.lineStyle(4, 0x9fd3ec, 0.8); g.beginPath(); g.arc(8, 64, 48, -0.9, 0.9); g.strokePath();
        g.generateTexture('golpe', 80, 128);
      }
      if (!this.textures.exists('puff')) { g.clear(); g.fillStyle(0xffffff, 1); g.fillCircle(12, 12, 12); g.generateTexture('puff', 24, 24); }
      if (!this.textures.exists('sombra')) { g.clear(); g.fillStyle(0x000000, 0.35); g.fillEllipse(20, 7, 40, 14); g.generateTexture('sombra', 40, 14); }
      if (!this.textures.exists('dardo')) {
        g.clear(); g.fillStyle(0x0b0814, 1).fillRect(0, 1, 18, 4); g.fillStyle(0x9a6a3a, 1).fillRect(3, 2, 11, 2);
        g.fillStyle(0x8cff5a, 1).fillRect(14, 2, 4, 2); g.fillStyle(0xf4f0e0, 1).fillRect(0, 1, 4, 4); g.generateTexture('dardo', 18, 6);
      }
      if (!this.textures.exists('moeda')) {
        g.clear(); g.fillStyle(0x3a2208, 1).fillCircle(6, 6, 6); g.fillStyle(0xe8a417, 1).fillCircle(6, 6, 5);
        g.fillStyle(0xffd84a, 1).fillCircle(6, 6, 3.5); g.fillStyle(0xfff3b0, 1).fillRect(4, 3, 2, 2); g.generateTexture('moeda', 12, 12);
      }
      if (!this.textures.exists('pix')) { g.clear(); g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 3, 3); g.generateTexture('pix', 3, 3); }   // partícula de 1 "pixel" da arte
      g.destroy();

      const radial = (key, size, stops) => {
        if (this.textures.exists(key)) return;
        const t = this.textures.createCanvas(key, size, size), ctx = t.getContext();
        const gr = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        stops.forEach(([o, c]) => gr.addColorStop(o, c));
        ctx.fillStyle = gr; ctx.fillRect(0, 0, size, size); t.refresh();
      };
      radial('brilho', 64, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
      radial('luzMask', 256, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.85)'], [1, 'rgba(255,255,255,0)']]);
      radial('vinheta', 512, [[0, 'rgba(6,10,30,0)'], [0.55, 'rgba(6,10,30,0.15)'], [1, 'rgba(4,6,22,0.8)']]);
      if (!this.textures.exists('feixe')) {          // feixe de luar: claro embaixo, some em cima e nas laterais
        const t = this.textures.createCanvas('feixe', 32, 128), c = t.getContext();
        const gh = c.createLinearGradient(0, 0, 32, 0);
        gh.addColorStop(0, 'rgba(255,255,255,0)'); gh.addColorStop(0.5, 'rgba(255,255,255,1)'); gh.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gh; c.fillRect(0, 0, 32, 128);
        c.globalCompositeOperation = 'destination-in';
        const gv = c.createLinearGradient(0, 0, 0, 128);
        gv.addColorStop(0, 'rgba(255,255,255,0)'); gv.addColorStop(1, 'rgba(255,255,255,1)');
        c.fillStyle = gv; c.fillRect(0, 0, 32, 128); t.refresh();
      }
      radial('vinhetaV', 512, [[0, 'rgba(255,0,0,0)'], [0.6, 'rgba(150,0,10,0.1)'], [1, 'rgba(210,0,20,0.75)']]);   // pouca vida
      if (!this.textures.exists('nevoa')) {          // névoa: manchas claras e suaves que emendam nas bordas
        const N = 256, t = this.textures.createCanvas('nevoa', N, N), c = t.getContext();
        let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 22; i++) {
          const x = rnd() * N, y = rnd() * N, r = 30 + rnd() * 60;
          for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
            const gr = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = gr; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
          }
        }
        t.refresh();
      }
      for (const k in NPC_PIX) {                      // moradores: cada letra é um pixel com a sua cor
        if (this.textures.exists('npc_' + k)) continue;
        const t = this.textures.createCanvas('npc_' + k, 16, 24), c = t.getContext();
        NPC_PIX[k].forEach((linha, y) => { for (let x = 0; x < linha.length; x++) { const cor = NPC_COR[linha[x]]; if (cor) { c.fillStyle = cor; c.fillRect(x, y, 1, 1); } } });
        t.refresh();
      }
      if (!this.textures.exists('anel')) {           // anel claro (ondas de luz e de terra)
        const t = this.textures.createCanvas('anel', 64, 64), c = t.getContext();
        const gr = c.createRadialGradient(32, 32, 18, 32, 32, 31);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gr; c.fillRect(0, 0, 64, 64); t.refresh();
      }
    }

    // folhas de animação do SpriteCook (carregadas antes do jogo começar)
    makeSheets() {
      const SH = window.LM_SHEETS || {}, IM = window.LM_IMAGES || {};
      this.sheets = {};
      for (const k in SH) {
        const c = SH[k], im = IM[k];
        if (!im) continue;
        if (!this.textures.exists('sh_' + k)) this.textures.addSpriteSheet('sh_' + k, im, { frameWidth: c.fw, frameHeight: c.fh });
        if (!this.anims.exists('a_' + k)) this.anims.create({ key: 'a_' + k, frames: this.anims.generateFrameNumbers('sh_' + k, { start: 0, end: c.frames - 1 }), frameRate: c.fps, repeat: c.loop ? -1 : 0 });
        this.sheets[k] = c;
      }
      const PI = window.LM_PICS || {}, PIMG = window.LM_PICIMG || {};
      for (const k in PI) if (PIMG[k] && !this.textures.exists('img_' + k)) this.textures.addImage('img_' + k, PIMG[k]);
      const DIMG = window.LM_DECORIMG || [];
      (window.LM_DECOR || []).forEach((d, i) => { if (DIMG[i] && !this.textures.exists('dec_' + i)) this.textures.addImage('dec_' + i, DIMG[i]); });
      const MIMG = window.LM_DECORMATAIMG || [];
      (window.LM_DECOR_MATA || []).forEach((d, i) => { if (MIMG[i] && !this.textures.exists('decm_' + i)) this.textures.addImage('decm_' + i, MIMG[i]); });
    }

    playPl(k, lock) {
      if (!this.plSheet || !this.sheets[k]) return;
      const cur = this.pl.anims.currentAnim;
      if (!lock && cur && cur.key === 'a_' + k) return;
      this.pl.play('a_' + k).setScale(this.sheets[k].scale);
      if (lock) {
        this.plLock = k;
        this.pl.once('animationcomplete-a_' + k, () => { if (this.plLock === k && !/_morte$/.test(k)) this.plLock = null; });
      }
    }

    tex(k) { return this.textures.exists('img_' + k) ? 'img_' + k : this.textures.exists('png_' + k) ? 'png_' + k : k; }
    img(k, x, y) {
      if (this.sheets && this.sheets[k]) {             // inimigo animado do SpriteCook
        const sp = this.add.sprite(x, y, 'sh_' + k).setScale(this.sheets[k].scale);
        sp.play('a_' + k); sp.anims.setProgress(Math.random());
        return this.addW(sp);
      }
      if (this.textures.exists('img_' + k)) {         // item/projétil do SpriteCook
        const c = (window.LM_PICS || {})[k] || {};
        return this.addW(this.add.image(x, y, 'img_' + k).setScale(c.scale || 1));
      }
      const key = this.tex(k), im = this.add.image(x, y, key);
      if (key !== k) { const want = ART[k].length * PX; im.setScale(want / im.height); }  // PNG do SpriteCook no mesmo tamanho
      return this.addW(im);
    }
    addW(o) { this.worldL.add(o); this.uiCam.ignore(o); return o; }
    addU(o) { this.uiL.add(o); this.cameras.main.ignore(o); return o; }

    // ---------- mundo ----------
    buildWorld() {
      const W = CFG.W, H = CFG.H, mata = this.S.fase === 2, R = mata ? 0 : CFG.RIVER;
      const PI = window.LM_PICS || {}, kChao = mata && this.textures.exists('img_tex_mata') ? 'tex_mata' : 'tex_chao';
      const temChao = this.textures.exists('img_' + kChao), temAgua = this.textures.exists('img_tex_agua');
      const agua = temAgua ? 'img_tex_agua' : 'agua', escAgua = temAgua ? PI.tex_agua.scale : 1;
      const chao = this.addW(this.add.tileSprite(0, 0, W, H, temChao ? 'img_' + kChao : 'chao').setOrigin(0).setDepth(-10000).setTint(temChao ? (mata ? 0x8798b4 : 0x93a8c2) : (mata ? 0x8fa49a : 0xb8c8d8)));
      if (temChao) chao.setTileScale(PI[kChao].scale);
      this.rio = this.add.tileSprite(0, 0, Math.max(1, R), H, agua).setOrigin(0).setDepth(-9000).setTileScale(escAgua).setVisible(!mata);
      if (temAgua) this.rio.setTint(0xa8bcd6);
      this.addW(this.rio);
      if (!mata) this.addW(this.add.rectangle(R - 5, 0, 10, H, 0x3b3328).setOrigin(0).setDepth(-8999));
      const rnd = (a, b) => a + Math.random() * (b - a);
      const lista = mata && (window.LM_DECOR_MATA || []).length ? window.LM_DECOR_MATA : window.LM_DECOR || [], pref = lista === window.LM_DECOR_MATA ? 'decm_' : 'dec_';
      const D = lista.map((d, i) => Object.assign({ key: pref + i }, d)).filter(d => this.textures.exists(d.key));
      if (D.length) this.espalharEnfeites(D, rnd, R, mata ? 360 : 300);
      else {
        for (let i = 0; i < 170; i++) this.img('tufo', rnd(R + 30, W - 20), rnd(10, H - 10)).setDepth(-6000).setAlpha(0.9);
        for (let i = 0; i < 45; i++) this.img('pedra', rnd(R + 30, W - 20), rnd(10, H - 10)).setDepth(-6000);
      }
      // pororoca: uma faixa de água que entra pelo lado do rio
      this.cheia = this.add.tileSprite(R - CFG.FLOOD_REACH - 40, 0, CFG.FLOOD_REACH + 40, H, agua).setOrigin(0).setDepth(-5000).setAlpha(0.88).setVisible(false).setTileScale(escAgua);
      if (temAgua) this.cheia.setTint(0xa8bcd6);
      this.espuma = this.add.rectangle(R, 0, 8, H, 0xdff4ff, 0.75).setOrigin(0.5, 0).setDepth(-4999).setVisible(false);
      this.addW(this.cheia); this.addW(this.espuma);
      // brilhos de lua na correnteza do rio (só na Beira do Rio)
      this.brilhosRio = mata ? null : Array.from({ length: 14 }, () => { const b = this.addW(this.add.image(-99, -99, 'brilho').setDepth(-8990).setBlendMode(Phaser.BlendModes.ADD).setTint(0xdff4ff).setVisible(false)); b.ph = Math.random() * 6; return b; });
      // vaga-lumes
      this.vagalumes = [];
      for (let i = 0; i < 60; i++) {
        const v = this.img('vagalume', rnd(R, W), rnd(0, H)).setDepth(8000).setBlendMode(Phaser.BlendModes.ADD);
        v.vx = rnd(-8, 8); v.vy = rnd(-8, 8); v.ph = rnd(0, 6);
        this.vagalumes.push(v);
      }
      this.sombra = this.img('sombra', 0, 0).setDepth(-4600);
      // luz quente da lamparina no chão (um só sprite somando cor: barato)
      this.luzQuente = this.addW(this.add.image(0, 0, 'brilho').setDepth(-4700).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffa050).setAlpha(0.16).setScale(5.5, 4));
      this.avisos = this.addW(this.add.graphics().setDepth(-4800));     // linhas de investida, alvos, poças, chuva de fogo
      this.barras = this.addW(this.add.graphics().setDepth(7100));      // vida dos assombrados
      if (this.sheets[this.hk + '_parada']) {
        this.plSheet = true;
        this.pl = this.addW(this.add.sprite(CFG.W / 2, CFG.H / 2, 'sh_' + this.hk + '_parada').setOrigin(0.5, 1));
        this.playPl(this.hk + '_parada');
      } else this.pl = this.img('pescadora', CFG.W / 2, CFG.H / 2);
      this.cameras.main.startFollow(this.pl, true, 0.12, 0.12);
    }

    espalharEnfeites(D, rnd, R, quantos) {
      const W = CFG.W, H = CFG.H;
      const terra = D.filter(d => d.tipo === 'chao' || d.tipo === 'alto'), rio = D.filter(d => d.tipo === 'rio');
      const margem = D.filter(d => d.tipo === 'margem'), canoa = D.find(d => d.tipo === 'canoa');
      const sorteia = lista => { const tot = lista.reduce((s, d) => s + (d.peso || 1), 0); let r = Math.random() * tot; for (const d of lista) { r -= d.peso || 1; if (r <= 0) return d; } return lista[0]; };
      const por = (d, x, y, prof) => this.addW(this.add.image(x, y, d.key).setOrigin(0.5, 1).setFlipX(Math.random() < 0.5).setDepth(prof));
      if (terra.length) for (let i = 0; i < quantos; i++) {
        const d = sorteia(terra), x = rnd(R + 40, W - 30), y = rnd(30, H - 10);
        if (Math.abs(x - W / 2) < 70 && Math.abs(y - H / 2) < 70) continue;      // deixa o começo livre
        por(d, x, y, d.tipo === 'alto' ? y : -6000);
        if (d.brilho) this.addW(this.add.image(x, y - d.h * 0.4, 'brilho').setTint(d.brilho).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setScale(0.9).setDepth(-5990));
      }
      if (rio.length) for (let i = 0; i < 45; i++) { const d = sorteia(rio); por(d, rnd(14, R - 24), rnd(20, H - 10), -8995).setAlpha(0.95); }
      if (margem.length) for (let y = 20; y < H; y += rnd(50, 130)) { const d = sorteia(margem); por(d, R + rnd(-22, 14), y, y); }
      if (canoa) por(canoa, R - 34, H * 0.42, -8994);
    }

    // ---------- partículas ----------
    makeParticles() {
      const em = (tex, cfg, prof) => this.addW(this.add.particles(0, 0, tex, Object.assign({ emitting: false, maxParticles: 160 }, cfg)).setDepth(prof));
      // estouro de cada monstro derrotado, na cor dele
      const estouro = cor => em('pix', { speed: { min: 50, max: 160 }, angle: { min: 0, max: 360 }, lifespan: { min: 260, max: 540 }, scale: { start: 1.3, end: 0 }, gravityY: 170, tint: cor }, 5250);
      this.pt = {
        visagem: estouro(0xbfe6ff), porco: estouro(0x7a4a9a), morcego: estouro(0x9a6ad8), cobra: estouro(0xa8c44e),
        matinta: estouro(0xc58aff), fogo: estouro(0xffa23a),
        macaco: estouro(0x9a7a5a), onca: estouro(0xf0c060), mapinguari: estouro(0xb0583a),
        // pétalas da saia de carimbó
        petala: em('pix', { speed: { min: 90, max: 210 }, angle: { min: 0, max: 360 }, lifespan: { min: 350, max: 650 }, scale: { start: 1.7, end: 0.3 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 }, tint: [0xff4a5a, 0xffd84a, 0x5ee07a, 0xffffff] }, 5290),
        // terra que voa no pisão do Mapinguari
        terra: em('pix', { speed: { min: 60, max: 200 }, angle: { min: 200, max: 340 }, lifespan: { min: 350, max: 700 }, scale: { start: 1.8, end: 0.4 }, gravityY: 320, tint: [0x6a5038, 0x8a6a48, 0x4a3a2a] }, 5260),
        // brasas subindo do fogo e do Boitatá
        brasa: em('pix', { speedX: { min: -18, max: 18 }, speedY: { min: -70, max: -25 }, lifespan: { min: 600, max: 1200 }, scale: { start: 1.1, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe08a, 0xffa23a, 0xff5a1a], blendMode: Phaser.BlendModes.ADD }, 5260),
        // poeira dos passos e respingos na água
        poeira: em('puff', { speedX: { min: -14, max: 14 }, speedY: { min: -16, max: -4 }, lifespan: 420, scale: { start: 0.22, end: 0.6 }, alpha: { start: 0.32, end: 0 }, tint: 0x9a8a72 }, -4700),
        respingo: em('pix', { speedX: { min: 20, max: 110 }, speedY: { min: -110, max: -30 }, gravityY: 260, lifespan: { min: 350, max: 620 }, scale: { start: 1.3, end: 0.4 }, alpha: { start: 0.95, end: 0 }, tint: [0xdff4ff, 0x9fd8ff] }, -4990),
        // estrelinhas douradas de subir de nível e de vitória
        assombro: em('pix', { speedX: { min: -12, max: 12 }, speedY: { min: -50, max: -20 }, lifespan: { min: 500, max: 900 }, scale: { start: 1.4, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xc58aff, 0x8a4ad8, 0xe0c0ff], blendMode: Phaser.BlendModes.ADD }, 5275),
        veneno: em('pix', { speedX: { min: -10, max: 10 }, speedY: { min: -40, max: -15 }, lifespan: { min: 400, max: 700 }, scale: { start: 1.2, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0x8cff5a, 0x4fd84a] }, 5270),
        lua: em('pix', { speed: { min: 60, max: 200 }, angle: { min: 200, max: 340 }, lifespan: { min: 300, max: 600 }, scale: { start: 1.5, end: 0 }, gravityY: 200, tint: [0xffffff, 0xcfe8ff, 0x9fd0ff], blendMode: Phaser.BlendModes.ADD }, 5280),
        folha: em('pix', { speed: { min: 140, max: 260 }, angle: { min: 0, max: 360 }, lifespan: { min: 350, max: 600 }, scale: { start: 1.6, end: 0.3 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 }, tint: [0x8fe07a, 0x5fb84a, 0xd8e86a] }, 5290),
        choque: em('pix', { speed: { min: 40, max: 140 }, angle: { min: 0, max: 360 }, lifespan: { min: 150, max: 320 }, scale: { start: 1.2, end: 0 }, tint: [0xffffff, 0x8ff4ff, 0xfff27a], blendMode: Phaser.BlendModes.ADD }, 5410),
        ouro: em('pix', { speed: { min: 110, max: 260 }, angle: { min: 0, max: 360 }, lifespan: { min: 450, max: 800 }, scale: { start: 1.6, end: 0 }, gravityY: 90, tint: [0xfff3b0, 0xffd84a, 0xffb02a], blendMode: Phaser.BlendModes.ADD }, 7600),
      };
    }
    estourar(kind, x, y) {
      const P = this.pt; if (!P) return;
      const e = P[kind] || (kind === 'boitata' || kind === 'seg' ? P.fogo : null);
      if (!e) return;
      e.explode(kind === 'boitata' || kind === 'mapinguari' ? 60 : kind === 'matinta' ? 40 : kind === 'seg' ? 10 : 6, x, y - 16);
    }

    // pausa curtinha no impacto: o jogo "segura" o quadro por alguns milésimos
    segurar(ms) { this.hitstopAte = Math.max(this.hitstopAte, (this.agora || 0) + ms); }

    // ---------- interface ----------
    buildUI() {
      // noite: uma camada escura com "buracos" de luz (Pescadora, fogo, reza, Boitatá...)
      this.escuro = this.addU(this.add.renderTexture(0, 0, this.scale.width, this.scale.height).setOrigin(0));
      this.carimbo = this.make.image({ key: 'luzMask', add: false });
      this.nevoa = this.addU(this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'nevoa').setOrigin(0).setTileScale(2.4).setTint(0xc8d6e8).setAlpha(0).setVisible(false));
      this.numeros = []; this.numerosG = []; this.faiscas = [];
      this.vinheta = this.addU(this.add.image(0, 0, 'vinheta').setOrigin(0));
      this.vinhetaV = this.addU(this.add.image(0, 0, 'vinhetaV').setOrigin(0).setAlpha(0));
      this.tintTela = this.addU(this.add.rectangle(0, 0, 10, 10, 0xa855f7, 0).setOrigin(0));
      this.hud = this.addU(this.add.graphics());
      if (this.textures.exists('img_ic_coracao')) this.icoVida = this.addU(this.add.image(16, 27, 'img_ic_coracao').setScale(20 / 32));
      this.tTempo = this.addU(this.add.text(0, 0, '0:00', TXT(22)).setOrigin(0.5, 0));
      this.tNivel = this.addU(this.add.text(0, 0, 'Nv 1', TXT(16)).setOrigin(0, 0));
      // feitiço da Vila: botão redondo no canto de baixo (ou barra de espaço / tecla E)
      this.icoFeitico = this.addU(this.add.image(0, 0, 'brilho').setVisible(false).setDepth(900));
      this.tFeitico = this.addU(this.add.text(0, 0, '', TXT(16, '#ffffff')).setOrigin(0.5).setVisible(false).setDepth(901));
      this.zonaFeitico = this.addU(this.add.rectangle(0, 0, 84, 84, 0x000000, 0.001).setVisible(false).setDepth(902).setInteractive());
      this.zonaFeitico.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); this.lancarFeitico(); });
      this.tAbates = this.addU(this.add.text(0, 0, '', TXT(14, '#cfe8ff')).setOrigin(1, 0));
      this.tMoedas = this.addU(this.add.text(0, 0, '', TXT(14, '#ffd84a')).setOrigin(1, 0));
      this.tChefe = this.addU(this.add.text(0, 0, '', TXT(15, '#ffd84a')).setOrigin(0.5, 0));
      this.tBanner = this.addU(this.add.text(0, 0, '', TXT(22, '#ffe9a8')).setOrigin(0.5).setAlpha(0).setAlign('center'));
      this.setas = this.addU(this.add.graphics());
      this.icones = [];
      this.joyG = this.addU(this.add.graphics());
      this.btnPausa = this.addU(this.add.rectangle(0, 0, 40, 40, 0x000000, 0.35).setOrigin(1, 0).setInteractive({ useHandCursor: true }));
      this.icoPausa = this.addU(this.add.graphics());
      this.btnSom = this.addU(this.add.rectangle(0, 0, 40, 40, 0x000000, 0.35).setOrigin(1, 0).setInteractive({ useHandCursor: true }));
      this.icoSom = this.addU(this.add.graphics());
      [this.btnPausa, this.icoPausa, this.btnSom, this.icoSom].forEach(o => o.setDepth(1000));   // sempre por cima dos painéis
      this.btnSom.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); const s = SOM(); if (s) { s.init(); s.ligarDesligar(); } this.desenharSom(); });
      this.btnPausa.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); this.togglePause(); });
      this.painel = null;
    }

    layout() {
      const w = this.scale.width, h = this.scale.height;
      this.uiCam.setSize(w, h);
      this.cameras.main.setSize(w, h);
      this.zoomBase = Phaser.Math.Clamp(Math.min(w, h) / 560, 0.75, 1.6);
      if (!(this.S && this.S.state === 'dead')) this.cameras.main.setZoom(this.zoomBase);
      this.vinheta.setDisplaySize(w, h);
      this.vinhetaV.setDisplaySize(w, h);
      if (this.icoVida) this.icoVida.setPosition(16, 27);
      if (this.escuro.resize) this.escuro.resize(w, h); else this.escuro.setSize(w, h);
      if (this.nevoa) this.nevoa.setSize(w, h);
      this.tintTela.setSize(w, h);
      this.tTempo.setPosition(w / 2, 22);
      this.tNivel.setPosition(10, 38);
      this.tAbates.setPosition(w - 102, 36);   // à esquerda dos botões de som e pausa
      this.tMoedas.setPosition(w - 102, 54);
      this.tChefe.setPosition(w / 2, w < 560 ? 84 : 52);     // celular em pé: embaixo da barra, para não bater nas moedas
      this.tBanner.setPosition(w / 2, h * 0.3).setWordWrapWidth(w - 40);
      this.btnPausa.setPosition(w - 8, 30);
      this.icoPausa.clear().fillStyle(0xffffff, 0.9).fillRect(w - 36, 40, 6, 20).fillRect(w - 24, 40, 6, 20);
      this.btnSom.setPosition(w - 54, 30);
      this.desenharSom();
      if (this.painel) this.painel.rebuild();
    }

    desenharSom() {
      const w = this.scale.width, g = this.icoSom, s = SOM(), on = !s || s.ligado, x = w - 86, y = 50;
      g.clear().fillStyle(0xffffff, 0.9).fillRect(x, y - 5, 6, 10).fillTriangle(x + 4, y, x + 14, y - 11, x + 14, y + 11);
      if (on) { g.lineStyle(2, 0xffffff, 0.9); g.beginPath(); g.arc(x + 15, y, 6, -0.9, 0.9); g.strokePath(); g.beginPath(); g.arc(x + 15, y, 11, -0.9, 0.9); g.strokePath(); }
      else { g.lineStyle(3, 0xff6060, 1).lineBetween(x + 18, y - 7, x + 30, y + 7).lineBetween(x + 30, y - 7, x + 18, y + 7); }
    }

    banner(text, big) {
      this.tBanner.setText(text).setFontSize(big ? 26 : 20).setColor(big ? '#ffd84a' : '#ffe9a8').setAlpha(1);
      this.tweens.killTweensOf(this.tBanner);
      this.tweens.add({ targets: this.tBanner, alpha: 0, delay: big ? 2600 : 1800, duration: 600 });
    }

    lancarFeitico() { if (this.mode === 'play' && !this.paused && this.S.state === 'play') LM.usarFeitico(this.S); }
    drawHUD() {
      const S = this.S, p = S.player, w = this.scale.width, g = this.hud;
      g.clear();
      const f = S.feitico, mostra = !!f && this.mode === 'play' && S.state === 'play';
      [this.icoFeitico, this.tFeitico, this.zonaFeitico].forEach(o => o && o.setVisible(mostra));
      if (mostra) {
        const x = w - 50, y = this.scale.height - 64, R = 31, pronto = f.cd <= 0;
        if (this.icoFeiticoKey !== f.key) {
          this.icoFeiticoKey = f.key;
          const key = this.tex(ICONES_ITEM[f.key]);
          if (this.textures.exists(key)) this.icoFeitico.setTexture(key);
          this.icoFeitico.setScale(36 / Math.max(this.icoFeitico.width || 36, this.icoFeitico.height || 36));
        }
        g.fillStyle(0x140c08, 0.78).fillCircle(x, y, R + 5);
        g.lineStyle(3, pronto ? 0xffd84a : 0x6a5a40, 1).strokeCircle(x, y, R + 5);
        this.icoFeitico.setPosition(x, y).setAlpha(pronto ? 1 : 0.45);
        this.zonaFeitico.setPosition(x, y);
        if (!pronto) {
          g.fillStyle(0x000000, 0.5).beginPath(); g.slice(x, y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (f.cd / f.max), false); g.fillPath();
          this.tFeitico.setPosition(x, y).setText(String(Math.ceil(f.cd)));
        } else {
          this.tFeitico.setText('');
          g.lineStyle(2, 0xffe8a0, 0.5 + 0.4 * Math.sin((this.agora || 0) / 200)).strokeCircle(x, y, R + 9);
        }
      }
      // barra de alma (xp) no topo
      g.fillStyle(0x000000, 0.55).fillRect(0, 0, w, 14);
      g.fillStyle(0x4fd8ff, 1).fillRect(0, 0, w * Math.min(1, p.xp / p.next), 14);
      g.fillStyle(0xffffff, 0.3).fillRect(0, 0, w * Math.min(1, p.xp / p.next), 4);
      g.fillStyle(0x0b0814, 1).fillRect(0, 14, w, 2);
      // vida
      const bw = Math.min(170, w * 0.38), bx = this.icoVida ? 28 : 8, fr = Math.max(0, p.hp / p.maxHp);
      g.fillStyle(0x1a0f0a, 0.85).fillRect(bx, 20, bw + 6, 15);
      g.lineStyle(2, 0x8a6a44, 1).strokeRect(bx, 20, bw + 6, 15);
      g.fillStyle(fr > 0.3 ? 0xd8323f : 0xff2a2a, 1).fillRect(bx + 3, 23, bw * fr, 9);
      g.fillStyle(0xffffff, 0.25).fillRect(bx + 3, 23, bw * fr, 3);          // brilho em cima da barra
      if (this.icoVida) this.icoVida.setScale((20 / 32) * (fr < 0.3 ? 1 + 0.18 * Math.abs(Math.sin((this.agora || 0) / 170)) : 1));
      // chefe
      if (S.boss && !S.boss.dead) {
        const bw2 = Math.min(320, w - 40), x = (w - bw2) / 2, y = 74;
        g.fillStyle(0x000000, 0.6).fillRect(x - 2, y - 2, bw2 + 4, 12);
        g.fillStyle(S.boss.kind === 'boitata' ? 0xff7a1a : S.boss.kind === 'mapinguari' ? 0xd0582a : 0xa855f7, 1).fillRect(x, y, bw2 * Math.max(0, S.boss.hp / S.boss.maxHp), 8);
        this.tChefe.setText(NOME_CHEFE[S.boss.kind] || '');
      } else this.tChefe.setText('');
      if (this.estouroAte && (this.agora || 0) < this.estouroAte) {
        const h = this.scale.height, pis = 0.35 + 0.35 * Math.sin((this.agora || 0) / 90), esq = this.ladoEstouro > 0, x = esq ? 0 : w - 26;
        g.fillStyle(0xff2a2a, pis * 0.5).fillRect(x, 0, 26, h);
        for (let yy = h * 0.2; yy < h * 0.85; yy += 70) {
          const d = esq ? 1 : -1, cx = esq ? 34 : w - 34;
          g.fillStyle(0xff5a4a, pis + 0.2).fillTriangle(cx + d * 16, yy, cx - d * 6, yy - 14, cx - d * 6, yy + 14);
        }
      }
      const t = Math.floor(S.t);
      this.tTempo.setText(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
      this.tNivel.setText('Nv ' + p.level);
      this.tAbates.setText(S.kills + ' abates');
      this.tMoedas.setText(this.mode === 'play' || this.mode === 'end' ? S.moedas + ' moedas' : '');
    }

    // ---------- controles ----------
    setupInput() {
      this.input.addPointer(2);
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ONE,TWO,THREE,P,ESC,SPACE,ENTER,E');
      this.joy = { active: false, id: -1, bx: 0, by: 0, x: 0, y: 0 };
      this.input.on('pointerdown', p => {
        if (p.x > this.scale.width - 110 && p.y < 80) return;          // botões de som e pausa
        if (this.S.feitico && this.mode === 'play' && p.x > this.scale.width - 96 && p.y > this.scale.height - 110) return;   // botão do feitiço
        if (this.mode === 'start') { if (this.time.now - (this.voltouEm || -1e9) > 250) this.startPlay(); return; }   // o toque do "Voltar" não começa a partida
        if (this.mode !== 'play' || this.paused || this.S.state !== 'play') return;
        this.joy = { active: true, id: p.id, bx: p.x, by: p.y, x: p.x, y: p.y };
      });
      this.input.on('pointermove', p => { if (this.joy.active && p.id === this.joy.id) { this.joy.x = p.x; this.joy.y = p.y; } });
      const up = p => { if (p.id === this.joy.id) this.joy.active = false; };
      this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
      this.input.keyboard.on('keydown', ev => {
        if (this.mode === 'start' && (ev.code === 'Space' || ev.code === 'Enter')) this.startPlay();
        if (this.mode === 'play' && (ev.code === 'KeyP' || ev.code === 'Escape')) this.togglePause();
        if (this.mode === 'play' && (ev.code === 'Space' || ev.code === 'KeyE')) this.lancarFeitico();
        if (this.S.state === 'levelup' && this.painel) { const i = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[ev.code]; if (i !== undefined) this.escolher(i); }
      });
    }

    readInput() {
      let dx = 0, dy = 0; const k = this.keys;
      if (k.A.isDown || k.LEFT.isDown) dx -= 1; if (k.D.isDown || k.RIGHT.isDown) dx += 1;
      if (k.W.isDown || k.UP.isDown) dy -= 1; if (k.S.isDown || k.DOWN.isDown) dy += 1;
      const g = this.joyG; g.clear();
      if (this.joy.active) {
        let jx = this.joy.x - this.joy.bx, jy = this.joy.y - this.joy.by;
        const L = Math.hypot(jx, jy), max = 46;
        if (L > max) { jx = jx / L * max; jy = jy / L * max; }
        g.fillStyle(0xffffff, 0.12).fillCircle(this.joy.bx, this.joy.by, max + 10);
        g.lineStyle(2, 0xffffff, 0.35).strokeCircle(this.joy.bx, this.joy.by, max + 10);
        g.fillStyle(0xffffff, 0.45).fillCircle(this.joy.bx + jx, this.joy.by + jy, 20);
        if (L > 8) { dx = jx / max; dy = jy / max; }
      }
      return { dx, dy };
    }

    togglePause() {
      if (this.mode !== 'play' || this.S.state !== 'play') return;
      this.paused = !this.paused;
      if (this.paused) this.painel = this.makePanel('Pausado', 'Toque em Continuar para voltar.', [{ title: 'Continuar', text: '', cb: () => this.togglePause() }]);
      else this.closePanel();
    }

    // ---------- painéis (início, nível, fim) ----------
    makePanel(titulo, sub, botoes) {
      this.closePanel();
      if (this.joyG) { this.joyG.clear(); this.joy.active = false; }
      if (this.setas) { this.setas.clear(); this.icones.forEach(i => i.setVisible(false)); }
      if (this.mode === 'play') this.anims.pauseAll();
      if (SOM()) SOM().abafar(true);
      const objs = [];
      const P = { objs, rebuild: () => { this.painel = this.makePanel(titulo, sub, botoes); } };
      const w = this.scale.width, h = this.scale.height;
      objs.push(this.addU(this.add.rectangle(0, 0, w, h, 0x05040c, 0.72).setOrigin(0).setInteractive()));
      const cw = Math.min(440, w - 28);
      let y = Math.max(40, h * 0.12);
      objs.push(this.addU(this.add.text(w / 2, y, titulo, TXT(Math.min(34, w / 13), '#ffd84a')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 30)));
      y += 52;
      if (sub) { const t = this.addU(this.add.text(w / 2, y, sub, TXT(16, '#dfe9ff')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(cw)); objs.push(t); y += t.height + 18; }
      // tela baixa (celular deitado): cartões mais compactos para caber tudo
      const altura = botoes.reduce((s, b) => s + (b.text ? 82 : 52) + 12, 0);
      const compacto = y + altura > h - 6;
      if (compacto) y = Math.max(y - 30, 70);
      botoes.forEach((b, i) => {
        const ch = compacto ? (b.text ? 62 : 46) : (b.text ? 82 : 52);
        let r;
        if (this.textures.exists('img_ui_painel')) {
          // moldura de madeira com cipós: desenhada em tamanho maior e reduzida, para os cantos caberem em cartões baixos
          const M = window.LM_UI_PAINEL || { esq: 30, dir: 30, cima: 30, baixo: 30, escala: 1 }, s = M.escala;
          r = this.addU(this.add.nineslice(w / 2, y - 4, 'img_ui_painel', undefined, cw / s, (ch + 8) / s, M.esq, M.dir, M.cima, M.baixo).setOrigin(0.5, 0).setScale(s).setInteractive({ useHandCursor: true }));
          const base = b.destaque ? 0xffd36a : null;
          if (base) r.setTint(base);
          r.on('pointerover', () => r.setTint(0xffe8b0)); r.on('pointerout', () => (base ? r.setTint(base) : r.clearTint()));
        } else {
          r = this.addU(this.add.rectangle(w / 2, y, cw, ch, 0x1d2a3f, 0.95).setOrigin(0.5, 0).setStrokeStyle(2, 0x7cf6ff, 0.8).setInteractive({ useHandCursor: true }));
          r.on('pointerover', () => r.setFillStyle(0x2a3d5c, 1)); r.on('pointerout', () => r.setFillStyle(0x1d2a3f, 0.95));
        }
        r.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); b.cb(); });
        objs.push(r);
        let tx = w / 2 - cw / 2 + 14;
        if (b.icone && this.textures.exists(this.tex(b.icone))) {
          const ic = this.addU(this.add.image(tx + 22, y + ch / 2, this.tex(b.icone)));
          ic.setScale(40 / Math.max(ic.width, ic.height));
          objs.push(ic); tx += 52;
        }
        const tl = this.addU(this.add.text(tx, y + (compacto ? 5 : 8), (botoes.length > 1 && b.text ? (i + 1) + '. ' : '') + b.title, TXT(compacto ? 16 : 19, '#ffffff')));
        objs.push(tl);
        if (b.tag) objs.push(this.addU(this.add.text(w / 2 + cw / 2 - 12, y + 12, b.tag, TXT(14, b.tag === 'NOVA' ? '#7cf6ff' : b.tag === 'LENDÁRIA' ? '#ffb347' : '#ffd84a')).setOrigin(1, 0)));
        if (b.destaque) objs.push(this.addU(this.add.image(tx - 30, y + ch / 2, 'brilho').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5)));
        if (b.text) objs.push(this.addU(this.add.text(tx, y + (compacto ? 26 : 34), b.text, TXT(compacto ? 12 : 14, this.textures.exists('img_ui_painel') ? '#f1e3c2' : '#bcd0e8')).setLineSpacing(-3).setWordWrapWidth(cw - 28 - (tx - (w / 2 - cw / 2 + 14)))));
        y += ch + (compacto ? 8 : 12);
      });
      objs.forEach(o => o.setDepth(950));      // por cima do cartão de cinema, por baixo dos botões de som e pausa
      P.fimY = y;                              // onde acabam os botões (o aviso de conquista vai logo abaixo)
      return P;
    }
    closePanel() { if (this.painel) { this.painel.objs.forEach(o => o.destroy()); this.painel = null; this.anims.resumeAll(); if (SOM()) SOM().abafar(false); } }

    showStart() { this.painel = this.makeTitulo(); }

    // ---------- Vila: gasta moedas em melhorias que ficam ----------
    abrirVila() { this.mode = 'vila'; this.painel = this.makeVila(); }
    // confere conquistas novas, paga as moedas e avisa
    conferirConquistas(S) {
      const v = this.vila, ok = conquistasFeitas(v, S || null);
      v.conq = v.conq || {};
      const novas = CONQUISTAS.filter(c => ok[c.k] && !v.conq[c.k]);
      if (!novas.length) return;
      novas.forEach(c => { v.conq[c.k] = true; v.moedas += c.moedas; });
      salvarVila(v);
      novas.forEach((c, i) => this.time.delayedCall(i * 2600, () => this.avisoConquista(c)));
    }
    avisoConquista(c) {
      const w = this.scale.width, h = this.scale.height, U = o => this.addU(o).setDepth(990);
      // na tela de fim de partida o título fica em cima: o aviso vai embaixo dos botões (ou no rodapé, se não couber)
      const fimY = this.mode === 'end' && this.painel && this.painel.fimY;
      const y = fimY ? (fimY + 62 <= h ? fimY + 30 : h - 32) : 92;
      const cw = Math.min(340, w - 24), x = w / 2;
      const fundo = U(this.add.rectangle(x, y, cw, 54, 0x2a1a10, 0.95).setStrokeStyle(2, 0xffd84a, 1));
      const t1 = U(this.add.text(x, y - 12, '★ Conquista: ' + c.nome, TXT(16, '#ffd84a')).setOrigin(0.5));
      const t2 = U(this.add.text(x, y + 12, '+' + c.moedas + ' moedas', TXT(13, '#fff3d0')).setOrigin(0.5));
      const tudo = [fundo, t1, t2];
      tudo.forEach(o => { o.setAlpha(0); o.y -= 20; });
      this.tweens.add({ targets: tudo, alpha: 1, y: '+=20', duration: 300, ease: 'Back.Out' });
      this.tweens.add({ targets: tudo, alpha: 0, delay: 2300, duration: 300, onComplete: () => tudo.forEach(o => o.destroy()) });
      const s = SOM(); if (s) { s.init(); s.tocar('bau'); }
    }
    abrirConquistas(pagina) { this.mode = 'conquistas'; this.paginaConq = pagina || 0; this.clique(); this.painel = this.makeConquistas(); }
    makeConquistas() {
      const { objs, U } = this.tela(0.92), w = this.scale.width, h = this.scale.height;
      const P = { objs, rebuild: () => { this.painel = this.makeConquistas(); } };
      const v = this.vila, feitas = CONQUISTAS.filter(c => v.conq && v.conq[c.k]).length;
      const tt = Math.min(32, w / 12);
      const tit = U(this.add.text(w / 2, 0, 'Conquistas', TXT(tt, '#ffd84a')).setOrigin(0.5, 0));
      let y = this.topoTela(tit.width); tit.setY(y); y += tt + 6;
      U(this.add.text(w / 2, y, feitas + ' de ' + CONQUISTAS.length + ' feitas', TXT(14, '#ffe8a0')).setOrigin(0.5, 0));
      y += 24;
      const duas = w >= 700, cols = duas ? 2 : 1, cw = duas ? Math.min(360, (w - 34) / 2) : Math.min(480, w - 20);
      const ch = 50, linhasCabem = Math.max(2, Math.floor((h - y - 70) / (ch + 6))), porPag = linhasCabem * cols;
      const pags = Math.ceil(CONQUISTAS.length / porPag), pag = Math.min(this.paginaConq || 0, pags - 1);
      CONQUISTAS.slice(pag * porPag, (pag + 1) * porPag).forEach((c, i) => {
        const col = i % cols, iy = y + Math.floor(i / cols) * (ch + 6), cx = w / 2 + (duas ? (col ? 1 : -1) * (cw / 2 + 7) : 0), x0 = cx - cw / 2;
        const ok = v.conq && v.conq[c.k];
        this.madeira(U, cx, iy + ch / 2, cw, ch, null, ok ? 0xffe2a0 : 0x8a8478);
        const g = U(this.add.graphics());
        g.fillStyle(ok ? 0xffd84a : 0x4a4440, 1).fillCircle(x0 + 24, iy + ch / 2, 13);
        U(this.add.text(x0 + 24, iy + ch / 2, ok ? '★' : '?', TXT(15, ok ? '#2a1206' : '#a09890')).setOrigin(0.5).setStroke('#000', 0));
        U(this.add.text(x0 + 46, iy + 6, c.nome, TXT(14, ok ? '#ffffff' : '#d8d0c0')));
        U(this.add.text(x0 + 46, iy + 24, c.texto, TXT(11, '#f1e3c2')).setWordWrapWidth(cw - 46 - 62).setLineSpacing(-3));
        U(this.add.text(x0 + cw - 10, iy + ch / 2, ok ? 'feita' : '+' + c.moedas, TXT(13, ok ? '#9fe87a' : '#ffd84a')).setOrigin(1, 0.5));
      });
      y += Math.ceil(Math.min(porPag, CONQUISTAS.length - pag * porPag) / cols) * (ch + 6) + 10;
      const by = Math.min(h - 26, y + 22), bw = Math.min(150, (w - 40) / 3);
      if (pags > 1) {
        U(this.add.text(w / 2, by - 34, 'página ' + (pag + 1) + ' de ' + pags, TXT(12, '#c9d6ea')).setOrigin(0.5));
        this.madeira(U, w / 2 - bw - 8, by, bw, 40, pag > 0 ? () => this.abrirConquistas(pag - 1) : null, pag > 0 ? 0xd8c8a8 : 0x6a6a6a);
        U(this.add.text(w / 2 - bw - 8, by, '<', TXT(20, '#fff3d0')).setOrigin(0.5));
        this.madeira(U, w / 2 + bw + 8, by, bw, 40, pag < pags - 1 ? () => this.abrirConquistas(pag + 1) : null, pag < pags - 1 ? 0xd8c8a8 : 0x6a6a6a);
        U(this.add.text(w / 2 + bw + 8, by, '>', TXT(20, '#fff3d0')).setOrigin(0.5));
      }
      this.madeira(U, w / 2, by, bw, 40, () => this.fecharTelas());
      U(this.add.text(w / 2, by, 'Voltar', TXT(17, '#fff3d0')).setOrigin(0.5));
      objs.forEach(o => o.setDepth(950));
      return P;
    }
    // guarda moedas, vitórias e recordes (pode ser chamado na vitória e de novo no fim do modo sem fim)
    guardarResultado() {
      const S = this.S, v = this.vila, total = LM.moedasDaPartida(S), ganho = total - (this.moedasDadas || 0);
      this.moedasDadas = total; v.moedas += ganho;
      const venceu = S.state === 'win' || S.semFim != null;
      if (venceu) { v.venceu = v.venceu || {}; v.venceu[S.fase] = true; }
      if (venceu && S.dif === 'brava') v.bravas = Object.assign({}, v.bravas, { [S.fase]: true });
      this.novoRecorde = false;
      if (S.semFim != null) {
        const d = Math.floor(S.t - S.semFim);
        v.recordes = v.recordes || {};
        if (d > (v.recordes[S.fase] || 0)) { v.recordes[S.fase] = d; this.novoRecorde = true; }
      }
      v.tutorial = true;
      salvarVila(v);
      this.conferirConquistas(S);
      return ganho;
    }
    // primeira noite: dicas curtas na hora certa
    dicasDaPrimeiraNoite() {
      const S = this.S, v = this.vila;
      if (v.tutorial || (v.venceu && Object.keys(v.venceu).length) || this.mode !== 'play') return;
      this.dicasVistas = this.dicasVistas || {};
      const lista = [
        [1, 'andar', 'Arraste o dedo na tela para andar (no PC: WASD ou setas)'],
        [7, 'almas', 'Suas armas atacam sozinhas. Pegue as almas azuis para subir de nível'],
        [16, 'feitico', S.feitico ? 'Toque no botão redondo (ou E) para usar seu feitiço' : null],
        [28, 'lenda', 'Arma no nível máximo + a bênção certa = arma LENDÁRIA'],
        [S.fase === 1 ? 108 : 104, 'aviso', 'Fique de olho nos avisos: os perigos da noite chegam com hora marcada'],
      ];
      for (const [t, k, txt] of lista) {
        if (txt && !this.dicasVistas[k] && S.t >= t) { this.dicasVistas[k] = true; this.mostrarDica(txt); break; }
      }
    }
    mostrarDica(txt) {
      const w = this.scale.width, h = this.scale.height;
      if (this.dicaObjs) this.dicaObjs.forEach(o => o.destroy());
      const t = this.addU(this.add.text(w / 2, h - 118, txt, TXT(15, '#fff3d0')).setOrigin(0.5).setAlign('center').setWordWrapWidth(Math.min(420, w - 40)).setPadding(12, 8, 12, 9).setBackgroundColor('#2a1a10e6').setDepth(940));
      this.dicaObjs = [t];
      t.setAlpha(0); this.tweens.add({ targets: t, alpha: 1, duration: 300 });
      this.tweens.add({ targets: t, alpha: 0, delay: 5200, duration: 500, onComplete: () => { t.destroy(); this.dicaObjs = null; } });
    }
    fecharVila() { this.conferirConquistas(null); this.closePanel(); this.mode = 'start'; this.voltouEm = this.time.now; this.showStart(); }
    comprar(k) {
      const V = LM.VILA[k], n = this.vila.nivel[k] || 0, preco = V.preco[n];
      if (preco === undefined || this.vila.moedas < preco) return;
      this.vila.moedas -= preco; this.vila.nivel[k] = n + 1; salvarVila(this.vila);
      this.S.bonus = this.vila.nivel;
      // a partida ainda não começou: refaz a Pescadora com a melhoria nova
      this.refazHeroina();
      const s = SOM(); if (s) { s.init(); s.tocar('item'); }
      this.painel.rebuild();
    }
    comprarHeroi(k) {
      const Hh = LM.HEROIS[k];
      if (!Hh || !Hh.preco || heroiLiberado(this.vila, k) || this.vila.moedas < Hh.preco) return;
      this.vila.moedas -= Hh.preco; this.vila.herois = Object.assign({}, this.vila.herois, { [k]: true }); salvarVila(this.vila);
      const s = SOM(); if (s) { s.init(); s.tocar('bau'); }
      this.painel.rebuild();
    }
    // ---------- ajudas de tela ----------
    opcoesPartida() { return Object.assign({}, this.escolha, { equip: this.vila.equip || {}, feitico: this.vila.feitico }); }
    // refaz a heroína com as compras da Vila (antes de a noite começar)
    refazHeroina() {
      const S2 = LM.createGame(undefined, this.vila.nivel, this.opcoesPartida());
      Object.assign(this.S.player, S2.player, { x: this.S.player.x, y: this.S.player.y }); this.S.bonus = S2.bonus; this.S.feitico = S2.feitico;
    }
    // botão de madeira com cipó (centro em cx, cy)
    madeira(U, cx, cy, bw, bh, cb, tint) {
      const M = window.LM_UI_PAINEL || { esq: 30, dir: 30, cima: 30, baixo: 30, escala: 1 }, s = M.escala;
      let b;
      if (this.textures.exists('img_ui_painel')) b = U(this.add.nineslice(cx, cy, 'img_ui_painel', undefined, bw / s, bh / s, M.esq, M.dir, M.cima, M.baixo).setScale(s));
      else b = U(this.add.rectangle(cx, cy, bw, bh, 0x1d2a3f, 0.95));
      if (tint && b.setTint) b.setTint(tint);
      if (cb) {
        b.setInteractive({ useHandCursor: true });
        b.on('pointerover', () => b.setTint && b.setTint(0xffe8b0));
        b.on('pointerout', () => { if (!b.setTint) return; if (tint) b.setTint(tint); else b.clearTint(); });
        b.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); cb(); });
      }
      return b;
    }
    tela(fundo) {
      this.closePanel();
      const objs = [], U = o => { objs.push(this.addU(o)); return o; };
      U(this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x05040c, fundo).setOrigin(0).setInteractive());
      return { objs, U };
    }
    fecharTelas() { this.closePanel(); this.mode = 'start'; this.voltouEm = this.time.now; this.showStart(); }
    clique() { const s = SOM(); if (s) { s.init(); s.tocar('alma'); } }
    // margem de cima das telas: desce o conteúdo quando ele bateria nos botões de som e pausa (canto de cima, à direita)
    topoTela(largura) { const w = this.scale.width, h = this.scale.height; return w / 2 + largura / 2 > w - 104 ? 76 : Math.max(10, h * 0.025); }
    // põe no meio da altura tudo o que a tela criou (menos o fundo, que é o primeiro)
    centrarTela(objs, y0, y1) {
      const dy = Math.max(0, (this.scale.height - (y1 - y0)) / 2 - y0);
      if (dy > 0) objs.forEach((o, i) => { if (i > 0) o.y += dy; });
    }

    // ---------- mapa da região: a trilha das fases ----------
    abrirMapa() { this.mode = 'mapa'; this.clique(); this.painel = this.makeMapa(); }
    makeMapa() {
      const { objs, U } = this.tela(0.92), w = this.scale.width, h = this.scale.height;
      const P = { objs, rebuild: () => { this.painel = this.makeMapa(); } };
      const tt = Math.min(34, w / 12);
      const tit = U(this.add.text(w / 2, 0, 'Para onde vamos?', TXT(tt, '#ffd84a')).setOrigin(0.5, 0));
      let y = this.topoTela(tit.width);
      tit.setY(y);
      y += tt + 10;
      // celular em pé: altura toda e corta as beiradas; com espaço: o mapa inteiro, quadrado;
      // tela baixa (celular deitado): corta em cima e embaixo para a trilha ficar grande
      const livreW = w - 24, livreH = h - y - 72, tem = this.textures.exists('img_mapa');
      const fonte = tem ? this.textures.get('img_mapa').getSourceImage() : { width: 256, height: 256 };
      const Tw = fonte.width, Th = fonte.height;
      let s;
      if (livreH > livreW * 1.15) s = Math.min(livreH, livreW * 1.8) / Th;
      else if (Math.min(livreW, livreH) >= 300) s = Math.min(livreW, livreH) / Th;
      else s = Math.max(0.5, Math.min(livreW / Tw, livreH / (0.72 * Th)));
      const mw = Math.min(livreW, Tw * s), mh = Math.min(livreH, Th * s), visW = mw / s, visH = mh / s;
      const cx0 = Phaser.Math.Clamp(0.54 * Tw - visW / 2, 0, Tw - visW), cy0 = Phaser.Math.Clamp(0.525 * Th - visH / 2, 0, Th - visH);
      const mx = w / 2 - mw / 2, my = y, L = Math.min(mw, mh);
      if (tem) U(this.add.image(mx - cx0 * s, my - cy0 * s, 'img_mapa').setOrigin(0).setScale(s).setCrop(cx0, cy0, visW, visH));
      else U(this.add.rectangle(mx, my, mw, mh, 0x0d1a14).setOrigin(0));
      const g = U(this.add.graphics());
      g.lineStyle(5, 0x4a2e18, 1).strokeRect(mx - 3, my - 3, mw + 6, mh + 6);
      g.lineStyle(2, 0xc89a5a, 1).strokeRect(mx - 3, my - 3, mw + 6, mh + 6);
      const pt = q => [mx + (q[0] * Tw - cx0) * s, my + (q[1] * Th - cy0) * s];
      const paradas = [
        { fase: 1, nome: 'Beira do Rio', q: [0.44, 0.79] },
        { fase: 2, nome: 'Mata Fechada', q: [0.52, 0.52] },
        { fase: 0, nome: 'Em breve', q: [0.64, 0.25] },
      ];
      // trilha pontilhada: acesa até onde já dá para ir
      const trilha = (a, b, aceso) => {
        const [x1, y1] = pt(a.q), [x2, y2] = pt(b.q);
        for (let t = 0.14; t < 0.88; t += 0.06) {
          const x = x1 + (x2 - x1) * t + Math.sin(t * Math.PI) * L * 0.035, yy = y1 + (y2 - y1) * t;
          g.fillStyle(aceso ? 0xffe08a : 0x8a8a8a, aceso ? 0.95 : 0.5).fillCircle(x, yy, Math.max(2, L / 170));
        }
      };
      trilha(paradas[0], paradas[1], faseLiberada(this.vila, 2));
      trilha(paradas[1], paradas[2], false);
      const r = Math.max(15, L / 21);
      const emBreve = this.add.text(w / 2, my + mh * 0.08, 'Em breve: novas lendas no fundo da mata!', TXT(15, '#ffe8a0')).setOrigin(0.5, 0).setPadding(8, 4, 8, 5).setBackgroundColor('#140c08dd').setAlpha(0).setWordWrapWidth(mw - 20).setAlign('center');
      paradas.forEach(pa => {
        const [x, yy] = pt(pa.q), aberta = !!pa.fase && faseLiberada(this.vila, pa.fase), atual = pa.fase === this.escolha.fase;
        if (atual) {
          const halo = U(this.add.image(x, yy, 'brilho').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(r / 9));
          this.tweens.add({ targets: halo, alpha: 0.3, scale: r / 7, duration: 750, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        }
        g.fillStyle(0x1a1210, 1).fillCircle(x, yy + 3, r + 2);
        g.fillStyle(aberta ? (atual ? 0xffd84a : 0xf0c060) : 0x5a5a62, 1).fillCircle(x, yy, r);
        g.lineStyle(3, 0x2a1206, 1).strokeCircle(x, yy, r);
        if (pa.fase && !aberta) {                      // cadeado
          g.fillStyle(0x2a2a30, 1).fillRect(x - r * 0.42, yy - r * 0.05, r * 0.84, r * 0.62);
          g.lineStyle(Math.max(2, r * 0.16), 0x2a2a30, 1).strokeCircle(x, yy - r * 0.12, r * 0.3);
        } else U(this.add.text(x, yy, pa.fase ? String(pa.fase) : '?', TXT(Math.round(r * 1.05), aberta ? '#2a1206' : '#d0d0d0')).setOrigin(0.5).setStroke('#0b0814', aberta ? 0 : Math.max(3, r / 5)));   // número escuro sem contorno: o 2 não vira 8
        const venceu = pa.fase && this.vila.venceu && this.vila.venceu[pa.fase];
        const lb = U(this.add.text(x, yy + r + 5, pa.nome + (venceu ? ' ★' : '') + (pa.fase && this.vila.bravas && this.vila.bravas[pa.fase] ? '★' : ''), TXT(15, aberta ? '#ffffff' : '#c0c0c0')).setOrigin(0.5, 0).setPadding(7, 3, 7, 4).setBackgroundColor('#140c08cc'));
        if (pa.fase && !aberta) U(this.add.text(x, yy + r + 30, 'vença a Beira do Rio', TXT(11, '#f1b080')).setOrigin(0.5, 0).setPadding(5, 2, 5, 3).setBackgroundColor('#140c08cc'));
        const alvo = U(this.add.rectangle(x, yy + r * 0.6, Math.max(r * 2.6, lb.width + 10), r * 3.4, 0x000000, 0.001).setInteractive({ useHandCursor: true }));
        alvo.on('pointerdown', (p, lx, ly, ev) => {
          ev && ev.stopPropagation();
          if (pa.fase) this.abrirCartao(pa.fase);
          else { emBreve.setAlpha(1); this.tweens.killTweensOf(emBreve); this.tweens.add({ targets: emBreve, alpha: 0, delay: 1800, duration: 500 }); }
        });
      });
      U(emBreve);
      const bw = Math.min(240, w - 60), bh = 44, by = Math.min(h - bh / 2 - 8, my + mh + 12 + bh / 2);
      this.madeira(U, w / 2, by, bw, bh, () => this.fecharTelas());
      U(this.add.text(w / 2, by, 'Voltar', TXT(19, '#fff3d0')).setOrigin(0.5));
      objs.forEach(o => o.setDepth(950));
      return P;
    }

    // ---------- cartão da fase: paisagem, eventos da noite e a heroína ----------
    abrirCartao(f) { this.mode = 'cartao'; this.cartaoFase = f; this.cartaoComprar = null; this.cartaoHeroi = this.escolha.heroi; this.cartaoDif = this.escolha.dif || 'normal'; this.clique(); this.painel = this.makeCartaoFase(); }
    makeCartaoFase() {
      const f = this.cartaoFase, { objs, U } = this.tela(0.92), w = this.scale.width, h = this.scale.height;
      const P = { objs, rebuild: () => { this.painel = this.makeCartaoFase(); } };
      const aperto = this.cartaoAperto === w + 'x' + h;      // já tentou e não coube: usa o tamanho menor
      const curto = h < 460, baixo = h < 600 || aperto, cw = Math.min(520, w - 20), px = w / 2 - cw / 2, folga = curto ? 6 : 10;
      const tt = Math.min(curto ? 24 : 30, w / 13);
      const tit = U(this.add.text(w / 2, 0, 'Fase ' + f + ' · ' + LM.FASES[f].nome, TXT(tt, '#ffd84a')).setOrigin(0.5, 0));
      const topo = this.topoTela(tit.width), alto = h - topo > w * 1.3;
      let y = topo;
      const y0 = y;
      tit.setY(y);
      y += tt + folga;
      // paisagem: o chão da fase, o rio na Beira do Rio e a sombra do chefe
      const ph = curto ? 60 : baixo ? 84 : alto ? Phaser.Math.Clamp((h - topo) * 0.24, 110, 220) : Math.min(160, Math.max(100, h * 0.2));
      const kc = f === 2 && this.textures.exists('img_tex_mata') ? 'img_tex_mata' : 'img_tex_chao';
      if (this.textures.exists(kc)) U(this.add.tileSprite(px, y, cw, ph, kc).setOrigin(0).setTileScale(2).setTint(f === 2 ? 0x8798b4 : 0x93a8c2));
      else U(this.add.rectangle(px, y, cw, ph, 0x1a2a20).setOrigin(0));
      if (f === 1 && this.textures.exists('img_tex_agua')) U(this.add.tileSprite(px, y, cw * 0.26, ph, 'img_tex_agua').setOrigin(0).setTileScale(2).setTint(0xa8bcd6));
      U(this.add.rectangle(px, y, cw, ph, 0x030b14, 0.3).setOrigin(0));
      const pe = y + ph - 4;
      const spr = (k, x, alt, tint, flip) => {
        const c = this.sheets[k];
        if (!c) return null;
        const sp = U(this.add.sprite(x, pe, 'sh_' + k).setOrigin(0.5, 1).setFlipX(!!flip));
        sp.play('a_' + k); sp.setScale(alt / c.fh);
        if (tint) sp.setTint(tint);
        return sp;
      };
      U(this.add.image(px + cw * 0.72, pe - ph * 0.35, 'brilho').setTint(f === 2 ? 0xff7a4a : 0xff9a2a).setBlendMode(Phaser.BlendModes.ADD).setScale(ph / 22).setAlpha(0.35));
      spr(f === 2 ? 'mapinguari' : 'boitata', px + cw * 0.72, ph * (f === 2 ? 1.2 : 1.3), 0x50405a, f !== 2);
      spr(f === 2 ? 'macaco' : 'visagem', px + cw * 0.42, ph * (f === 2 ? 0.75 : 0.95), 0x6a7290, true);
      spr(f === 2 ? 'onca' : 'porco', px + cw * 0.9, ph * (f === 2 ? 0.95 : 0.6), 0x6a7290, false);
      const gm = U(this.add.graphics());
      gm.lineStyle(4, 0x4a2e18, 1).strokeRect(px - 2, y - 2, cw + 4, ph + 4);
      gm.lineStyle(2, 0xc89a5a, 1).strokeRect(px - 2, y - 2, cw + 4, ph + 4);
      y += ph + folga;
      let ev = f === 2 ? '2:00 Estouro de queixadas  ·  2:45 Matinta Perera\n4:00 Neblina  ·  5:30 MAPINGUARI' : '2:00 Matinta Perera  ·  4:00 Pororoca\n5:30 BOITATÁ';
      if (curto && w >= 560) ev = ev.replace('\n', '  ·  ');
      const te = U(this.add.text(w / 2, y, ev, TXT(curto ? 12 : 14, '#dfe9ff')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(cw));
      y += te.height + (curto ? 4 : 8);
      const aberta = faseLiberada(this.vila, f), linha = curto ? 18 : 22;
      if (!aberta) { U(this.add.text(w / 2, y, 'Para abrir: vença a Beira do Rio', TXT(14, '#f1b080')).setOrigin(0.5, 0)); y += linha; }
      else if (this.vila.venceu && this.vila.venceu[f]) { const br = this.vila.bravas && this.vila.bravas[f]; U(this.add.text(w / 2, y, br ? 'Você venceu esta noite até na Brava ★★' : 'Você já venceu esta noite ★', TXT(14, br ? '#ffb08a' : '#9fe87a')).setOrigin(0.5, 0)); y += linha; }
      U(this.add.text(w / 2, y, 'Escolha a heroína', TXT(curto ? 14 : 16, '#ffffff')).setOrigin(0.5, 0));
      y += curto ? 20 : 24;
      const ks = Object.keys(LM.HEROIS), hw = Math.min(180, (cw - 12) / ks.length - 6);
      const hh = curto ? 84 : baixo ? 104 : alto ? Phaser.Math.Clamp((h - topo) * 0.21, 124, 190) : Math.min(160, Math.max(118, h * 0.19));
      ks.forEach((k, i) => {
        const x = w / 2 + (i - (ks.length - 1) / 2) * (hw + 12), lib = heroiLiberado(this.vila, k), sel = this.cartaoHeroi === k, H = LM.HEROIS[k];
        // heroína trancada: dá para comprar aqui mesmo (1º toque pede confirmação, 2º compra e já escolhe)
        const daCompra = !lib && H.preco && this.vila.moedas >= H.preco, confirmando = daCompra && this.cartaoComprar === k;
        const toque = lib ? () => { this.cartaoComprar = null; this.cartaoHeroi = k; this.clique(); this.painel.rebuild(); }
          : daCompra ? () => {
            if (!confirmando) { this.cartaoComprar = k; this.clique(); this.painel.rebuild(); return; }
            this.cartaoComprar = null; this.cartaoHeroi = k; this.comprarHeroi(k);
          } : null;
        this.madeira(U, x, y + hh / 2, hw, hh, toque, sel ? 0xffd36a : lib ? null : confirmando ? 0xffe2a0 : daCompra ? null : 0x8a8a8a);
        if (sel) U(this.add.image(x, y + hh * 0.45, 'brilho').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(hh / 40).setAlpha(0.35));
        const c = this.sheets[k + '_parada'];
        if (c) {
          const sp = U(this.add.sprite(x, y + hh - 32, 'sh_' + k + '_parada', 0).setOrigin(0.5, 1));
          sp.setScale((hh - 52) / (c.fh * 0.9));
          if (sel) sp.play('a_' + k + '_parada'); else if (!lib) sp.setTint(0x6a6a7a);
        }
        U(this.add.text(x, y + hh - 30, H.nome, TXT(13, lib ? '#ffffff' : '#c0c0c0')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(hw - 10));
        U(this.add.text(x, y + hh - 14, lib ? (sel ? 'ESCOLHIDA' : 'toque para escolher') : confirmando ? 'Toque de novo para comprar' : daCompra ? 'Comprar: ' + H.preco + ' moedas' : H.preco + ' moedas (você tem ' + this.vila.moedas + ')', TXT(11, sel ? '#ffd84a' : lib ? '#c9d6ea' : daCompra ? '#ffd84a' : '#f1b080')).setOrigin(0.5, 0));
      });
      y += hh + (curto ? 8 : 12);
      // dificuldade da noite: três botões lado a lado
      const DS = LM.DIFICULDADES, dks = Object.keys(DS), dh = curto ? 30 : 38, dw = Math.min(150, (Math.min(cw, 460) - 16) / 3);
      dks.forEach((k, i) => {
        const x = w / 2 + (i - 1) * (dw + 8), sel = this.cartaoDif === k;
        this.madeira(U, x, y + dh / 2, dw, dh, () => { this.cartaoDif = k; this.clique(); this.painel.rebuild(); }, sel ? (k === 'brava' ? 0xff9a7a : 0xffd36a) : 0x9a9488);
        U(this.add.text(x, y + dh / 2, DS[k].nome, TXT(curto ? 13 : 15, sel ? '#fff3d0' : '#c8c0b0')).setOrigin(0.5));
      });
      y += dh + 4;
      const Dsel = DS[this.cartaoDif] || DS.normal;
      if (!curto && !aperto) {
      const td = U(this.add.text(w / 2, y, Dsel.texto + (Dsel.moedas !== 1 && this.cartaoDif !== 'brava' ? '. Paga ' + String(Dsel.moedas).replace('.', ',') + 'x moedas' : ''), TXT(11, this.cartaoDif === 'brava' ? '#ffb08a' : '#c9d6ea')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(cw));
      y += td.height + 10;
      } else y += 4;
      const pode = aberta && heroiLiberado(this.vila, this.cartaoHeroi);
      const juntos = curto && w >= 560;                // tela deitada e baixa: os dois botões lado a lado
      const bw = juntos ? 200 : Math.min(260, w - 60), bh = juntos ? 44 : 50, jx = juntos ? w / 2 - 110 : w / 2;
      this.madeira(U, jx, y + bh / 2, bw, bh, pode ? () => this.jogar(f, this.cartaoHeroi, this.cartaoDif) : null, pode ? 0xffe2a0 : 0x7a7a7a);
      const tj = U(this.add.text(jx, y + bh / 2, pode ? 'Jogar' : 'Bloqueado', TXT(juntos ? 21 : 23, pode ? '#fff3d0' : '#bdbdbd')).setOrigin(0.5));
      if (pode) this.tweens.add({ targets: tj, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      if (juntos) {
        this.madeira(U, w / 2 + 110, y + bh / 2, 200, bh, () => this.abrirMapa(), 0xd8c8a8);
        U(this.add.text(w / 2 + 110, y + bh / 2, 'Voltar ao mapa', TXT(16, '#fff3d0')).setOrigin(0.5));
        y += bh;
      } else {
        y += bh + 8;
        const vw = Math.min(220, w - 80);
        this.madeira(U, w / 2, y + 20, vw, 40, () => this.abrirMapa(), 0xd8c8a8);
        U(this.add.text(w / 2, y + 20, 'Voltar ao mapa', TXT(16, '#fff3d0')).setOrigin(0.5));
        y += 40;
      }
      if (!aperto && y > h - 6) {                     // passou da tela: refaz mais compacto
        objs.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
        this.cartaoAperto = w + 'x' + h;
        return this.makeCartaoFase();
      }
      this.centrarTela(objs, y0, y);
      objs.forEach(o => o.setDepth(950));
      return P;
    }
    jogar(f, heroi, dif) {
      dif = dif || this.escolha.dif || 'normal';
      const mesma = f === this.S.fase && heroi === this.S.heroi && dif === this.S.dif;
      this.escolha = { fase: f, heroi, dif }; salvarEscolha(this.escolha);
      if (mesma) { this.closePanel(); this.mode = 'start'; this.startPlay(); return; }
      window.__lmComecar = true;                  // o mapa da fase precisa ser refeito: reinicia e já começa
      this.scene.restart();
    }

    // ---------- Vila Ribeirinha: quatro barracas com moradores ----------
    makeVila() {
      const { objs, U } = this.tela(0.55), w = this.scale.width, h = this.scale.height;
      const P = { objs, rebuild: () => { this.painel = this.makeVila(); } };
      // cenário: chão de terra, o rio embaixo e lamparinas
      if (this.textures.exists('img_tex_chao')) U(this.add.tileSprite(0, 0, w, h, 'img_tex_chao').setOrigin(0).setTileScale(2).setTint(0x6a7890));
      const rioH = Math.min(90, h * 0.12);
      if (this.textures.exists('img_tex_agua')) U(this.add.tileSprite(0, h - rioH, w, rioH, 'img_tex_agua').setOrigin(0).setTileScale(2).setTint(0x8aa0c0));
      U(this.add.rectangle(0, h - rioH - 6, w, 8, 0x3b3328).setOrigin(0));
      U(this.add.rectangle(0, 0, w, h, 0x030b14, 0.45).setOrigin(0));
      U(this.add.image(0, 0, 'vinheta').setOrigin(0).setDisplaySize(w, h));
      const tt = Math.min(36, w / 11);
      const tit = U(this.add.text(w / 2, 0, 'Vila Ribeirinha', TXT(tt, '#ffd84a')).setOrigin(0.5, 0).setStroke('#2a1206', 6));
      let y = this.topoTela(tit.width);
      tit.setY(y);
      y += tt + 6;
      U(this.add.text(w / 2, y, 'Você tem ' + this.vila.moedas + ' moedas', TXT(16, '#ffe8a0')).setOrigin(0.5, 0));
      y += 22;
      const eq = this.vila.equip || {}, E = LM.EQUIPS, F = LM.FEITICOS;
      const usando = 'Roupa: ' + (eq.roupa ? E.roupa[eq.roupa].nome : 'nenhuma') + '  ·  Amuleto: ' + (eq.amuleto ? E.amuleto[eq.amuleto].nome : 'nenhum') + '  ·  Feitiço: ' + (this.vila.feitico ? F[this.vila.feitico].nome : 'nenhum');
      const tu = U(this.add.text(w / 2, y, usando, TXT(12, '#c9d6ea')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 30));
      y += tu.height + 10;
      const ks = Object.keys(LOJAS), cols = w >= 760 || (w >= 560 && h < 520) ? 4 : 2, linhas = Math.ceil(ks.length / cols), gap = 12;
      const bw = Math.min(cols === 4 ? 300 : 230, (w - 24 - (cols - 1) * gap) / cols);
      const bh = Math.max(120, Math.min(cols === 4 ? 320 : 230, (h - y - rioH - 70) / linhas - 34, bw * 1.15));
      y = Math.max(y, y + (h - rioH - y - (linhas * (bh + 34 + gap) + 56)) / 2);     // barracas no meio da tela
      ks.forEach((k, i) => {
        const L = LOJAS[k], col = i % cols, lin = Math.floor(i / cols);
        const cx = w / 2 + (col - (cols - 1) / 2) * (bw + gap), top = y + lin * (bh + 34 + gap);
        this.barraca(U, k, L, cx, top, bw, bh);
      });
      const by = Math.min(h - 30, y + linhas * (bh + 34 + gap) + 22);
      const b2 = Math.min(220, (w - 36) / 2), bx1 = w / 2 - b2 / 2 - 6, bx2 = w / 2 + b2 / 2 + 6;
      this.madeira(U, bx1, by, b2, 44, () => this.fecharVila());
      U(this.add.text(bx1, by, 'Voltar', TXT(19, '#fff3d0')).setOrigin(0.5));
      this.madeira(U, bx2, by, b2, 44, () => { this.clique(); this.abrirCodigo(); }, 0xc8e0ff);
      U(this.add.text(bx2, by, 'Passar progresso', TXT(w < 420 ? 14 : 16, '#e8f4ff')).setOrigin(0.5));
      objs.forEach(o => o.setDepth(950));
      return P;
    }
    // janela do código de progresso: copiar daqui, colar no outro lugar (app ou Claude)
    abrirCodigo() {
      if (document.getElementById('lm-codigo')) return;
      const kb = this.input.keyboard;
      if (kb) { kb.enabled = false; if (kb.disableGlobalCapture) kb.disableGlobalCapture(); }
      const meu = gerarCodigo(this.vila, this.escolha);
      const caixa = document.createElement('div');
      caixa.id = 'lm-codigo';
      caixa.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(5,4,12,.86);display:flex;align-items:center;justify-content:center;font-family:"Pixelify Sans",monospace;';
      caixa.innerHTML = `<div style="width:min(440px,92vw);max-height:92vh;overflow:auto;background:#2a1a10;border:3px solid #c89a5a;border-radius:8px;padding:14px;color:#f1e3c2;box-sizing:border-box">
        <div style="color:#ffd84a;font-size:20px;margin-bottom:6px">Passar progresso</div>
        <div style="font-size:13px;line-height:1.35;margin-bottom:8px">Moedas, compras, heroínas e noites vencidas vão num código. Copie aqui e cole no outro lugar onde você joga (o app ou o link do Claude).</div>
        <textarea id="lm-meu" readonly style="width:100%;height:64px;font-size:11px;box-sizing:border-box;background:#140c08;color:#ffe8a0;border:1px solid #6a4a2a;border-radius:4px">${meu}</textarea>
        <button id="lm-copiar" style="margin:6px 0 12px;width:100%;padding:9px;font:inherit;font-size:16px;background:#5a3a1a;color:#fff3d0;border:2px solid #c89a5a;border-radius:6px">Copiar meu código</button>
        <div style="font-size:13px;margin-bottom:4px">Colar código de outro lugar:</div>
        <textarea id="lm-colar" placeholder="LM1-..." style="width:100%;height:64px;font-size:11px;box-sizing:border-box;background:#140c08;color:#c8e0ff;border:1px solid #6a4a2a;border-radius:4px"></textarea>
        <div id="lm-aviso" style="font-size:13px;min-height:18px;margin:6px 0;color:#ffb08a"></div>
        <button id="lm-usar" style="width:100%;padding:9px;font:inherit;font-size:16px;background:#2a4a6a;color:#e8f4ff;border:2px solid #7cb0e8;border-radius:6px">Usar o código colado</button>
        <button id="lm-fechar" style="margin-top:8px;width:100%;padding:9px;font:inherit;font-size:16px;background:#3a3028;color:#f1e3c2;border:2px solid #8a7a68;border-radius:6px">Fechar</button>
      </div>`;
      document.body.appendChild(caixa);
      ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown', 'keyup'].forEach(ev => caixa.addEventListener(ev, e => e.stopPropagation()));
      const $ = id => caixa.querySelector('#' + id), aviso = (t, c) => { $('lm-aviso').textContent = t; $('lm-aviso').style.color = c || '#ffb08a'; };
      const fechar = () => {
        caixa.remove();
        if (kb) { kb.enabled = true; if (kb.enableGlobalCapture) kb.enableGlobalCapture(); }
      };
      $('lm-fechar').onclick = fechar;
      $('lm-copiar').onclick = () => {
        const t = $('lm-meu'); t.focus(); t.select();
        const ok = () => aviso('Código copiado! Agora cole no outro lugar.', '#9fe87a');
        const manual = () => aviso('Não deu para copiar sozinho: o código já está selecionado, copie com o dedo (ou Ctrl+C).');
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(meu).then(ok, () => { try { document.execCommand('copy') ? ok() : manual(); } catch (x) { manual(); } }); else if (document.execCommand('copy')) ok(); else manual(); } catch (x) { manual(); }
      };
      let pendente = null;
      $('lm-usar').onclick = () => {
        if (pendente) {                                   // segundo toque: confirma
          this.vila = Object.assign({ nivel: {} }, pendente.v); salvarVila(this.vila);
          if (pendente.e) { this.escolha = Object.assign({}, this.escolha, pendente.e); salvarEscolha(this.escolha); }
          fechar(); window.__lmComecar = false; this.scene.restart();
          return;
        }
        const d = lerCodigo($('lm-colar').value);
        if (!d) { aviso('Esse código não está certo. Confira se copiou ele inteiro, começando com LM1-.'); return; }
        pendente = d;
        aviso(`O código tem ${d.v.moedas} moedas. Isso troca o progresso daqui (${this.vila.moedas} moedas) pelo do código. Toque de novo para confirmar.`, '#ffe8a0');
        $('lm-usar').textContent = 'Confirmar troca';
      };
      $('lm-colar').oninput = () => { pendente = null; $('lm-usar').textContent = 'Usar o código colado'; aviso(''); };
    }

    // uma barraca: toldo listrado, morador atrás do balcão e o nome embaixo
    barraca(U, k, L, cx, top, bw, bh) {
      const teto = bh * 0.2, balcao = top + bh * 0.64, x0 = cx - bw / 2;
      U(this.add.image(cx, top + teto, 'brilho').setTint(0xffb45a).setBlendMode(Phaser.BlendModes.ADD).setScale(bw / 40, bh / 50).setAlpha(0.35));
      const g = U(this.add.graphics());
      g.fillStyle(0x1a120c, 0.92).fillRect(x0 + 12, top + teto, bw - 24, balcao - top - teto);
      g.fillStyle(0x4a2e18, 1).fillRect(x0 + 6, top + teto * 0.5, 8, bh - teto * 0.5).fillRect(x0 + bw - 14, top + teto * 0.5, 8, bh - teto * 0.5);
      const n = 6, lw = bw / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle(i % 2 ? L.cor : 0xf3ead8, 1).fillRect(x0 + i * lw, top, lw + 1, teto);
        g.fillTriangle(x0 + i * lw, top + teto, x0 + (i + 1) * lw, top + teto, x0 + (i + 0.5) * lw, top + teto + lw * 0.42);
      }
      g.lineStyle(2, 0x1a1210, 1).strokeRect(x0, top, bw, teto);
      // morador
      const alt = (balcao - top - teto) * 1.25;
      let npc;
      if (this.textures.exists('img_' + k)) { npc = U(this.add.image(cx, balcao + alt * 0.42, 'img_' + k).setOrigin(0.5, 1)); npc.setScale(alt / npc.height); }
      else if (this.textures.exists('npc_' + k)) npc = U(this.add.image(cx, balcao + alt * 0.42, 'npc_' + k).setOrigin(0.5, 1).setScale(alt / 24));
      if (npc) this.respirar(npc);
      // balcão com mercadoria
      const g2 = U(this.add.graphics());
      g2.fillStyle(0x7a4a22, 1).fillRect(x0 + 4, balcao, bw - 8, bh - (balcao - top));
      g2.fillStyle(0x5a3214, 1).fillRect(x0 + 4, balcao, bw - 8, 5);
      g2.lineStyle(2, 0x1a1210, 1).strokeRect(x0 + 4, balcao, bw - 8, bh - (balcao - top));
      (L.balcao || []).forEach((ic, j) => {
        const key = this.tex(ic);
        if (!this.textures.exists(key)) return;
        const im = U(this.add.image(x0 + bw * (j ? 0.81 : 0.19), balcao - 2, key).setOrigin(0.5, 1));
        im.setScale(Math.min(46, bw * 0.17) / Math.max(im.width, im.height));
      });
      // nome
      const tn = U(this.add.text(cx, top + bh + 4, L.nome + ' · ' + L.quem, TXT(14, '#ffffff')).setOrigin(0.5, 0).setPadding(6, 2, 6, 3).setBackgroundColor('#140c08cc'));
      if (tn.width > bw - 2) tn.setScale((bw - 2) / tn.width);   // celular em pé: o nome não passa da barraca
      const ts = U(this.add.text(cx, top + bh + 22, L.sub, TXT(11, '#ffd84a')).setOrigin(0.5, 0));
      if (ts.width > bw - 2) ts.setScale((bw - 2) / ts.width);
      const alvo = U(this.add.rectangle(cx, top + (bh + 34) / 2, bw, bh + 34, 0x000000, 0.001).setInteractive({ useHandCursor: true }));
      alvo.on('pointerover', () => g.setAlpha(0.85)); alvo.on('pointerout', () => g.setAlpha(1));
      alvo.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); this.abrirBarraca(k); });
    }

    // ---------- dentro da barraca: o que o morador vende ----------
    // morador "vivo" sem animação gerada: respira (estica e encolhe de leve a partir dos pés) e, ao abrir a loja, faz um balanço de cumprimento
    respirar(im, cumprimenta) {
      const sx = im.scaleX, sy = im.scaleY, d = 1500 + Math.random() * 600;
      this.tweens.add({ targets: im, scaleY: sy * 1.025, scaleX: sx * 0.992, duration: d, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: Math.random() * 800 });
      if (cumprimenta) { im.setAngle(-6); this.tweens.add({ targets: im, angle: 0, duration: 650, ease: 'Back.Out' }); }
    }
    abrirBarraca(k) { this.mode = 'vila'; this.lojaAberta = k; this.clique(); this.painel = this.makeBarraca(); }
    makeBarraca() {
      const k = this.lojaAberta, L = LOJAS[k], { objs, U } = this.tela(0.9), w = this.scale.width, h = this.scale.height;
      const P = { objs, rebuild: () => { this.painel = this.makeBarraca(); } };
      const cw = Math.min(520, w - 20), x0 = w / 2 - cw / 2, topo = this.topoTela(cw), alto = h - topo > w * 1.3;
      let y = topo;
      const y0 = y;
      // morador falando
      const rh = alto ? Math.min(150, h * 0.19) : Math.min(110, h * 0.15);
      if (this.textures.exists('img_' + k)) { const im = U(this.add.image(x0 + rh * 0.4, y + rh, 'img_' + k).setOrigin(0.5, 1)); im.setScale(rh / im.height); this.respirar(im, true); }
      else if (this.textures.exists('npc_' + k)) U(this.add.image(x0 + rh * 0.4, y + rh, 'npc_' + k).setOrigin(0.5, 1).setScale(rh / 24));
      const bx = x0 + rh * 0.85;
      const nm = U(this.add.text(bx, y + 2, L.nome + ' · ' + L.quem, TXT(20, '#ffd84a'))), cabe = x0 + cw - bx - 4;
      if (nm.width > cabe) nm.setFontSize(Math.max(13, Math.floor(20 * cabe / nm.width)));     // nome comprido: letra menor
      const bal = U(this.add.text(bx, y + 30, '"' + L.fala + '"', TXT(13, '#f1e3c2')).setWordWrapWidth(x0 + cw - bx - 4).setPadding(8, 5, 8, 6).setBackgroundColor('#2a1a10dd'));
      y += Math.max(rh, 30 + bal.height) + 6;
      U(this.add.text(w / 2, y, 'Você tem ' + this.vila.moedas + ' moedas', TXT(14, '#ffe8a0')).setOrigin(0.5, 0));
      y += 22;
      // a lista: uma coluna; na tela baixa e larga (celular deitado), duas colunas para caber tudo
      const itens = L.itens, livre = h - y - 66, duas = livre / itens.length - 8 < 52 && w >= 560;
      const cols = duas ? 2 : 1, colW = duas ? (Math.min(760, w - 20) - 10) / 2 : cw, linhas = Math.ceil(itens.length / cols);
      const ch = Math.max(48, Math.min(alto ? 80 : 66, livre / linhas - 8));
      itens.forEach(([tipo, chave], i) => {
        const it = this.itemDaLoja(tipo, chave), col = i % cols, iy = y + Math.floor(i / cols) * (ch + 8);
        const cx = w / 2 + (duas ? (col ? 1 : -1) * (colW / 2 + 5) : 0), xi = cx - colW / 2;
        this.madeira(U, cx, iy + ch / 2, colW, ch, it.acao ? () => it.acao() : null, it.tint);
        let tx = xi + 14;
        if (it.icone) {
          const key = it.icone.startsWith('sh_') ? it.icone : this.tex(it.icone);
          if (this.textures.exists(key)) { const im = U(this.add.image(tx + 18, iy + ch / 2, key, it.icone.startsWith('sh_') ? 0 : undefined)); im.setScale((duas ? 30 : 34) / Math.max(im.width, im.height)); tx += duas ? 40 : 44; }
        }
        const ty = iy + Math.max(duas ? 4 : 6, (ch - 62) / 2);
        U(this.add.text(tx, ty, it.nome, TXT(duas ? 14 : 16, '#ffffff')));
        U(this.add.text(tx, ty + (duas ? 17 : 20), it.texto, TXT(duas ? 11 : 12, '#f1e3c2')).setWordWrapWidth(xi + colW - 12 - tx - (duas ? 80 : 92)).setLineSpacing(-3));
        U(this.add.text(xi + colW - 12, iy + ch / 2, it.status, TXT(duas ? 12 : 13, it.cor)).setOrigin(1, 0.5).setAlign('right'));
      });
      y += linhas * (ch + 8);
      const by = Math.min(h - 26, y + 26);
      this.madeira(U, w / 2, by, Math.min(240, w - 60), 42, () => { this.clique(); this.painel = this.makeVila(); }, 0xd8c8a8);
      U(this.add.text(w / 2, by, 'Voltar à vila', TXT(17, '#fff3d0')).setOrigin(0.5));
      this.centrarTela(objs, y0, by + 21);
      objs.forEach(o => o.setDepth(950));
      return P;
    }
    // como cada coisa da barraca aparece e o que acontece ao tocar
    itemDaLoja(tipo, k) {
      const v = this.vila, moedas = v.moedas;
      if (tipo === 'vila') {
        const V = LM.VILA[k], n = v.nivel[k] || 0, preco = V.preco[n];
        const pode = preco !== undefined && moedas >= preco;
        return { icone: ICONES_VILA[k], nome: V.name + '  (Nv ' + n + '/' + V.preco.length + ')', texto: V.text, status: preco === undefined ? 'MÁXIMO' : preco + ' moedas',
          cor: preco === undefined ? '#9fe87a' : pode ? '#ffd84a' : '#b0a090', tint: pode ? null : preco === undefined ? 0xd8f0c0 : 0x8a8a8a, acao: pode ? () => this.comprar(k) : null };
      }
      if (tipo === 'heroi') {
        const H = LM.HEROIS[k], tem = heroiLiberado(v, k), pode = !tem && moedas >= H.preco;
        return { icone: 'sh_' + k + '_parada', nome: 'Heroína: ' + H.nome, texto: H.texto, status: tem ? 'COMPRADA' : H.preco + ' moedas',
          cor: tem ? '#9fe87a' : pode ? '#ffd84a' : '#b0a090', tint: tem ? 0xd8f0c0 : pode ? null : 0x8a8a8a, acao: pode ? () => this.comprarHeroi(k) : null };
      }
      // roupa, amuleto ou feitiço: compra uma vez e escolhe qual usar
      const D = tipo === 'feitico' ? LM.FEITICOS[k] : LM.EQUIPS[tipo][k];
      const tem = !!(v.itens && v.itens[k]), usando = tipo === 'feitico' ? v.feitico === k : !!(v.equip && v.equip[tipo] === k);
      const pode = !tem && moedas >= D.preco;
      return { icone: ICONES_ITEM[k], nome: D.nome, texto: D.texto, status: usando ? 'USANDO' : tem ? 'Usar' : D.preco + ' moedas',
        cor: usando ? '#9fe87a' : tem ? '#7cf6ff' : pode ? '#ffd84a' : '#b0a090', tint: usando ? 0xd8f0c0 : (tem || pode) ? null : 0x8a8a8a,
        acao: tem ? () => this.usarItem(tipo, k) : pode ? () => this.comprarItem(tipo, k, D.preco) : null };
    }
    comprarItem(tipo, k, preco) {
      if (this.vila.moedas < preco) return;
      this.vila.moedas -= preco; this.vila.itens = Object.assign({}, this.vila.itens, { [k]: true });
      const s = SOM(); if (s) { s.init(); s.tocar('bau'); }
      this.usarItem(tipo, k, true);
    }
    usarItem(tipo, k, comprou) {
      if (tipo === 'feitico') this.vila.feitico = this.vila.feitico === k && !comprou ? null : k;     // tocar de novo tira
      else { const e = Object.assign({}, this.vila.equip); e[tipo] = e[tipo] === k && !comprou ? null : k; this.vila.equip = e; }
      salvarVila(this.vila); this.refazHeroina();
      if (!comprou) this.clique();
      this.painel.rebuild();
    }

    // tela de título: logo, a Pescadora com a lamparina e os monstros espreitando na sombra
    makeTitulo() {
      this.closePanel();
      const w = this.scale.width, h = this.scale.height, objs = [];
      const P = { objs, rebuild: () => { this.painel = this.makeTitulo(); } };
      const U = o => { objs.push(this.addU(o)); return o; };
      U(this.add.rectangle(0, 0, w, h, 0x05040c, 0.45).setOrigin(0).setInteractive());
      U(this.add.image(0, 0, 'vinheta').setOrigin(0).setDisplaySize(w, h));
      // tela deitada e baixa (celular de lado): logo e cena à esquerda, botões à direita
      const dois = h < 520 && w > h * 1.35;
      const cxL = dois ? w * 0.29 : w / 2, cxR = dois ? w * 0.71 : w / 2, larg = dois ? w * 0.42 : w;
      const tam = dois ? Math.min(76, larg / 4.4, h * 0.19) : Math.min(88, w / 5.6);
      let y = dois ? Math.max(10, h * 0.04) : Math.max(26, h * 0.07);
      const logo = (txt, yy, size) => {
        const t = U(this.add.text(cxL, yy, txt, TXT(size, '#ffd84a')).setOrigin(0.5, 0).setStroke('#2a1206', Math.max(6, size / 6)).setShadow(0, 6, '#000000', 0, true, true));
        try { const g = t.context.createLinearGradient(0, 0, 0, t.height); g.addColorStop(0.15, '#fff3b0'); g.addColorStop(0.55, '#ffd84a'); g.addColorStop(0.95, '#e8801a'); t.setFill(g); } catch (e) {}
        return t;
      };
      const l1 = logo('LENDAS', y, tam);
      const l2 = logo('da Mata', y + tam * 0.98, Math.round(tam * 0.62));
      [l1, l2].forEach((t, i) => { const y0 = t.y; t.setAlpha(0).setY(y0 - 30); this.tweens.add({ targets: t, y: y0, alpha: 1, duration: 650, delay: i * 140, ease: 'Back.Out' }); });
      y += tam * 0.98 + tam * 0.62 * 1.15;
      const E = this.escolha, liberaFase = faseLiberada(this.vila, E.fase), liberaHeroi = heroiLiberado(this.vila, E.heroi);
      // coluna dos botões: embaixo do logo, ou à direita na tela deitada
      let yb = dois ? Math.max(cxR + larg / 2 > w - 104 ? 76 : 14, (h - 250) / 2) : y;
      // a noite escolhida num botão grande: tocar abre o mapa (fase) e o cartão (heroína)
      const sw = Math.min(330, dois ? larg : w - 40), sh = 54;
      this.madeira(U, cxR, yb + sh / 2, sw, sh, () => this.abrirMapa(), 0xffe2a0);
      U(this.add.text(cxR, yb + sh / 2 - 9, 'Fase ' + E.fase + ' · ' + LM.FASES[E.fase].nome, TXT(17, '#fff3d0')).setOrigin(0.5));
      U(this.add.text(cxR, yb + sh / 2 + 12, LM.HEROIS[E.heroi].nome + '  ·  ' + LM.DIFICULDADES[E.dif || 'normal'].nome + '  ·  trocar >', TXT(12, '#ffd84a')).setOrigin(0.5));
      const brilhoChip = U(this.add.image(cxR, yb + sh / 2, 'brilho').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(sw / 36, sh / 30).setAlpha(0.12));
      this.tweens.add({ targets: brilhoChip, alpha: 0.32, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      yb += sh + 10;
      // cena: a heroína no meio e os monstros da fase na sombra
      const cenaY = dois ? y : yb;
      const cenaH = dois ? Phaser.Math.Clamp(h - y - 12, 70, 210) : Phaser.Math.Clamp(h - yb - 214, 80, 230), pe = cenaY + cenaH;
      const spr = (k, x, alt, flip) => {
        const c = this.sheets[k];
        if (!c) { const im = U(this.add.image(x, pe, this.tex(/_parada$/.test(k) ? 'pescadora' : k)).setOrigin(0.5, 1)); im.setScale(alt / im.height); return im; }
        const sp = U(this.add.sprite(x, pe, 'sh_' + k).setOrigin(0.5, 1).setFlipX(!!flip));
        sp.play('a_' + k); sp.setScale(alt / c.fh);
        return sp;
      };
      const lado = dois ? Math.min(110, larg * 0.3) : Math.min(170, w * 0.31);
      U(this.add.image(cxL, pe - cenaH * 0.4, 'brilho').setTint(0xffb45a).setBlendMode(Phaser.BlendModes.ADD).setScale(cenaH / 26).setAlpha(0.32));
      const mata = E.fase === 2 && this.sheets.macaco && this.sheets.mapinguari;
      const vis = spr(mata ? 'macaco' : 'visagem', cxL - lado, cenaH * (mata ? 0.6 : 0.78), true).setTint(0x56627e).setAlpha(0.9);
      const mat = spr(mata ? 'mapinguari' : 'matinta', cxL + lado, cenaH * (mata ? 1.05 : 0.92), false).setTint(0x4a4466);
      this.tweens.add({ targets: vis, y: pe - 8, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      U(this.add.image(cxL, pe - 2, 'sombra').setScale(cenaH / 70));
      const heroi = spr(this.hk + '_parada', cxL, cenaH * 0.98, false);
      if (!liberaHeroi && heroi.setTint) heroi.setTint(0x6a6a7a);
      this.tweens.add({ targets: mat, x: mat.x - 5, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      if (!dois) yb = pe + 10;
      const pode = liberaFase && liberaHeroi;
      if (!pode) U(this.add.text(cxR, yb, !liberaFase ? 'Esta fase abre quando você vencer a Beira do Rio' : 'Compre a ' + LM.HEROIS[E.heroi].nome + ' na Vila', TXT(13, '#f1b080')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(larg - 40));
      yb += 22;
      // botão de madeira
      const cw = Math.min(300, dois ? larg - 10 : w - 60), ch = 54;
      let b;
      if (this.textures.exists('img_ui_painel')) {
        const M = window.LM_UI_PAINEL || { esq: 30, dir: 30, cima: 30, baixo: 30, escala: 1 }, s = M.escala;
        b = U(this.add.nineslice(cxR, yb + ch / 2, 'img_ui_painel', undefined, cw / s, ch / s, M.esq, M.dir, M.cima, M.baixo).setScale(s));
      } else b = U(this.add.rectangle(cxR, yb + ch / 2, cw, ch, 0x1d2a3f, 0.95).setStrokeStyle(2, 0x7cf6ff, 0.8));
      b.setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setTint && b.setTint(0xffe8b0)); b.on('pointerout', () => b.clearTint && b.clearTint());
      b.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); if (pode) this.startPlay(); else this.abrirMapa(); });
      const bt = U(this.add.text(cxR, yb + ch / 2, pode ? 'Começar' : 'Escolher outra', TXT(24, '#fff3d0')).setOrigin(0.5));
      if (pode) this.tweens.add({ targets: bt, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      yb += ch + 10;
      // botão da Vila (melhorias permanentes)
      const vh = 42, mw2 = (cw - 8) / 2, xv = cxR - mw2 / 2 - 4, xc = cxR + mw2 / 2 + 4;
      this.madeira(U, xv, yb + vh / 2, mw2, vh, () => this.abrirVila(), 0xd8c8a8);
      U(this.add.text(xv, yb + vh / 2 - 8, 'Vila', TXT(16, '#ffd84a')).setOrigin(0.5));
      U(this.add.text(xv, yb + vh / 2 + 10, this.vila.moedas + ' moedas', TXT(12, '#fff3d0')).setOrigin(0.5));
      const nConq = CONQUISTAS.filter(c => this.vila.conq && this.vila.conq[c.k]).length;
      this.madeira(U, xc, yb + vh / 2, mw2, vh, () => this.abrirConquistas(0), 0xd8c8a8);
      U(this.add.text(xc, yb + vh / 2 - 8, 'Conquistas', TXT(16, '#ffd84a')).setOrigin(0.5));
      U(this.add.text(xc, yb + vh / 2 + 10, '★ ' + nConq + ' de ' + CONQUISTAS.length, TXT(12, '#fff3d0')).setOrigin(0.5));
      yb += vh + 14;
      U(this.add.text(cxR, yb, 'Arraste o dedo na tela (celular) ou use WASD (PC).\nAs armas atacam sozinhas. Sobreviva até o ' + (E.fase === 2 ? 'Mapinguari!' : 'Boitatá!'), TXT(dois ? 12 : 14, '#c9d6ea')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(dois ? larg : w - 30));
      objs.forEach(o => o.setDepth(950));
      return P;
    }
    trocarEscolha(campo, dir) {
      const ops = campo === 'fase' ? Object.keys(LM.FASES).map(Number) : Object.keys(LM.HEROIS);
      const i = ops.indexOf(this.escolha[campo]);
      this.escolha[campo] = ops[(i + dir + ops.length) % ops.length];
      salvarEscolha(this.escolha);
      const s = SOM(); if (s) { s.init(); s.tocar('alma'); }
      this.scene.restart();                       // refaz o mapa e a heroína com a escolha nova
    }
    startPlay(forcar) {
      if (this.mode !== 'start') return;
      if (!forcar && !((this.escolha.fase === 1 || fase2Liberada(this.vila)) && heroiLiberado(this.vila, this.escolha.heroi))) return;
      this.closePanel(); this.mode = 'play';
      const s = SOM(); if (s) { s.init(); if (s.estiloMusica) s.estiloMusica(this.S.fase); s.iniciarMusica(); s.abafar(false); }
    }

    showLevelUp() {
      const S = this.S;
      const evo = S.offer.some(o => o.kind === 'evo');
      this.painel = this.makePanel('Subiu de nível!', evo ? 'Uma arma pode virar LENDÁRIA!' : 'Escolha uma bênção da mata:', S.offer.map((o, i) => ({ title: o.title, text: o.text, tag: o.tag, icone: ICONES[o.key], destaque: o.kind === 'evo', cb: () => this.escolher(i) })));
    }
    escolher(i) {
      if (this.S.state !== 'levelup') return;
      const o = this.S.offer && this.S.offer[i];
      LM.choose(this.S, i); this.closePanel(); this.joy.active = false;
      if (o && o.kind === 'evo') {                 // arma lendária: festa dourada
        const p = this.S.player, s = SOM();
        this.banner('Arma lendária: ' + o.title + '!', true);
        this.flashTela(0xffd84a, 0.35);
        if (this.pt) this.pt.ouro.explode(50, p.x, p.y - 24);
        if (s) s.tocar('bau');
      }
    }

    showEnd() {
      const S = this.S, t = Math.floor(S.t);
      const venceu = S.state === 'win', semFim = S.semFim != null;
      this.mode = 'end'; this.joy.active = false;
      const armas = Object.entries(S.weapons).map(([k, w]) => w.lvl > WEAPONS[k].max ? LM.nomeArma(k, w) + ' ★' : WEAPONS[k].name + ' ' + w.lvl).join(', ');
      const ganho = this.guardarResultado(), total = this.moedasDadas;
      const relogio = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
      const difTxt = S.dif !== 'normal' ? ' (noite ' + LM.DIFICULDADES[S.dif].nome.toLowerCase() + ')' : '';
      let titulo, linhaExtra = '';
      if (venceu) titulo = 'Você sobreviveu à noite!';
      else if (semFim) {
        const d = S.t - S.semFim, rec = (this.vila.recordes || {})[S.fase] || 0;
        titulo = 'A mata te alcançou!';
        linhaExtra = `\nModo sem fim: ${relogio(d)}${this.novoRecorde ? '  NOVO RECORDE!' : '  (recorde ' + relogio(rec) + ')'}`;
      } else titulo = 'A noite venceu...';
      const botoes = [];
      if (venceu) {
        const rec = (this.vila.recordes || {})[S.fase];
        botoes.push({ title: 'Continuar na mata', text: 'Modo sem fim: a noite fica cada vez mais pesada' + (rec ? ' (recorde ' + relogio(rec) + ')' : ''), destaque: true, cb: () => this.continuarSemFim() });
      }
      botoes.push({ title: 'Jogar de novo', text: '', cb: () => this.scene.restart() },
        { title: 'Ir para a Vila', text: '', cb: () => { window.__lmAbrirVila = true; this.scene.restart(); } });
      this.painel = this.makePanel(titulo,
        `Tempo: ${relogio(t)}   Nível: ${S.player.level}   Abates: ${S.kills}\nArmas: ${armas}\nMoedas: +${semFim ? total : ganho}${difTxt}  (você tem ${this.vila.moedas})${linhaExtra}`,
        botoes);
    }
    continuarSemFim() {
      if (!LM.continuarSemFim(this.S)) return;
      this.closePanel(); this.endAt = 0; this.mode = 'play';
      const s = SOM(); if (s) { s.init(); s.abafar(false); }
    }

    // ---------- loop ----------
    update(time, delta) {
      const dt = Math.min(delta / 1000, 0.05);
      const S = this.S;
      this.agora = time;
      this.rio.tilePositionY -= dt * 14;
      for (const v of this.vagalumes) { v.x += v.vx * dt; v.y += v.vy * dt; v.setAlpha(0.35 + 0.65 * Math.max(0, Math.sin(time / 600 + v.ph))); }
      if (this.mode !== 'play') { this.atualizarFx(dt); this.syncAll(time); this.drawHUD(); return; }
      const input = this.readInput();
      // a regra só anda fora da pausa e fora da "pausa de impacto"; os eventos só são lidos no quadro em que a regra andou
      const rodou = !this.paused && time >= this.hitstopAte;
      if (rodou) {
        LM.update(S, input, dt);
        this.cartaoNoQuadro = S.events.some(e => e.type === 'boss' || e.type === 'aviso');
        for (const ev of S.events) this.onEvent(ev);
        this.emitirParticulas(dt);
      }
      if (SOM()) SOM().intensidade = S.boss && !S.boss.dead ? 1 : 0;
      if (S.state === 'levelup' && !this.painel) {
        // um instante para ver o brilho de subir de nível antes do painel
        if (!this.nivelAt) this.nivelAt = time + 380;
        if (time >= this.nivelAt) { this.nivelAt = 0; this.showLevelUp(); }
      }
      if (this.mode === 'play' && S.state === 'play' && S.t >= this.proxConq) {
        this.proxConq = S.t + 1;
        this.conferirConquistas(S);
        this.dicasDaPrimeiraNoite();
      }
      if ((S.state === 'dead' || S.state === 'win') && this.mode === 'play') {
        if (!this.endAt) this.endAt = time + (S.state === 'dead' ? 1600 : 900);
        if (time >= this.endAt) this.showEnd();
      }
      this.medirDesempenho(delta);
      this.atualizarFx(dt);
      this.syncAll(time);
      this.drawLights(time);
      this.atualizarAmbiente(time, delta / 1000);
      this.drawHUD();
      // vinheta vermelha pulsando quando a vida está baixa
      const baixa = S.state === 'play' && S.player.hp / S.player.maxHp < 0.3;
      this.vinhetaV.setAlpha(baixa ? 0.5 + 0.3 * Math.sin(time / 170) : Math.max(0, this.vinhetaV.alpha - dt * 2));
      if (S.state === 'play' && !this.paused) this.drawMarkers(time); else { this.setas.clear(); this.icones.forEach(i => i.setVisible(false)); }
      if (S.state !== 'play' || this.paused) { this.joyG.clear(); this.joy.active = false; }
    }

    // liga o modo leve quando o aparelho não aguenta (menos luzes, partículas e números) e desliga quando sobra fôlego
    medirDesempenho(delta) {
      this.fpsMedia = (this.fpsMedia || 60) * 0.95 + (1000 / Math.max(1, delta)) * 0.05;
      if (!this.leve && this.fpsMedia < 42) { this.leveT = (this.leveT || 0) + delta; if (this.leveT > 1500) { this.leve = true; this.leveT = 0; } }
      else if (this.leve && this.fpsMedia > 57) { this.leveT = (this.leveT || 0) + delta; if (this.leveT > 6000) { this.leve = false; this.leveT = 0; } }
      else this.leveT = 0;
    }

    emitirParticulas(dt) {
      const S = this.S, P = this.pt, p = S.player, v = this.cameras.main.worldView;
      if (!P) return;
      if (this.leve && Math.random() < 0.6) return;      // modo leve: bem menos partículas
      const dentro = (x, y) => x > v.x - 40 && x < v.right + 40 && y > v.y - 40 && y < v.bottom + 40;
      const R = Math.random;
      for (const e of S.effects) if (e.kind === 'fogo' && dentro(e.x, e.y) && R() < 0.35) P.brasa.emitParticleAt(e.x + (R() - 0.5) * e.r, e.y - 10, 1);
      for (const e of S.enemies) {
        if (e.kind === 'boitata' && dentro(e.x, e.y)) P.brasa.emitParticleAt(e.x + (R() - 0.5) * 34, e.y - 20, R() < 0.5 ? 2 : 1);
        else if (e.kind === 'seg' && dentro(e.x, e.y) && R() < (this.leve ? 0.02 : 0.06)) P.brasa.emitParticleAt(e.x, e.y - 14, 1);
      }
      for (const f of S.eprojs) if (R() < 0.4) P.brasa.emitParticleAt(f.x, f.y - 10, 1);
      let nv = 0;
      for (const e of S.enemies) {
        if (e.poison > 0 && nv < 30 && R() < 0.06 && dentro(e.x, e.y)) { nv++; P.veneno.emitParticleAt(e.x + (R() - 0.5) * 14, e.y - 18, 1); }
        if (e.elite && R() < 0.3 && dentro(e.x, e.y)) P.assombro.emitParticleAt(e.x + (R() - 0.5) * e.r * 1.6, e.y - e.r, 1);
      }
      for (const q of S.pocas) if (R() < 0.08 && dentro(q.x, q.y)) P.veneno.emitParticleAt(q.x + (R() - 0.5) * q.r * 1.4, q.y + (R() - 0.5) * q.r * 0.6, 1);
      // poeira (ou respingo, na água) a cada passo
      if (p.moving && S.state === 'play') {
        this.poeiraT -= dt;
        if (this.poeiraT <= 0) { this.poeiraT = 0.16; if (p.inWater) P.respingo.emitParticleAt(p.x, p.y + 4, 3); else P.poeira.emitParticleAt(p.x + (R() - 0.5) * 8, p.y + 4, 1); }
      }
      // espuma voando na frente da pororoca
      const fx = S.floodX;
      if (fx > CFG.RIVER + 2 && fx > v.x - 20 && fx < v.right + 20) for (let i = 0; i < 3; i++) P.respingo.emitParticleAt(fx, v.y + R() * v.height, 1);
    }

    // cartão de cinema: faixas pretas, nome grande e uma frase (chefes e pororoca)
    cartao(titulo, frase, cor) {
      const w = this.scale.width, h = this.scale.height, faixa = Math.round(Math.min(90, h * 0.13));
      if (this.cartaoObjs) this.cartaoObjs.forEach(o => o.destroy());
      const cima = this.addU(this.add.rectangle(0, -faixa, w, faixa, 0x000000, 0.92).setOrigin(0).setDepth(900));
      const baixo = this.addU(this.add.rectangle(0, h, w, faixa, 0x000000, 0.92).setOrigin(0).setDepth(900));
      const tam = Math.min(54, w / 8);
      const t1 = this.addU(this.add.text(w / 2 - 60, h * 0.44, titulo, TXT(tam, cor)).setOrigin(0.5).setDepth(901).setAlpha(0).setShadow(0, 4, '#000000', 0, true, true));
      if (t1.width > w - 24) t1.setScale((w - 24) / t1.width);   // celular em pé: título comprido encolhe em vez de cortar nas bordas
      const t2 = this.addU(this.add.text(w / 2 + 60, h * 0.44 + tam * 0.85, frase, TXT(16, '#f1e3c2')).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 40).setDepth(901).setAlpha(0));
      if (t2.width > w - 16) t2.setScale((w - 16) / t2.width);
      const linha = this.addU(this.add.rectangle(w / 2, h * 0.44 + tam * 0.6, 0, 3, parseInt(cor.slice(1), 16), 1).setDepth(901));
      const meus = this.cartaoObjs = [cima, baixo, t1, t2, linha];
      this.tweens.add({ targets: cima, y: 0, duration: 260, ease: 'Quad.Out' });
      this.tweens.add({ targets: baixo, y: h - faixa, duration: 260, ease: 'Quad.Out' });
      this.tweens.add({ targets: t1, x: w / 2, alpha: 1, duration: 380, delay: 120, ease: 'Back.Out' });
      this.tweens.add({ targets: t2, x: w / 2, alpha: 1, duration: 380, delay: 260, ease: 'Quad.Out' });
      this.tweens.add({ targets: linha, width: Math.min(360, w - 60), duration: 420, delay: 200, ease: 'Quad.Out' });
      this.tweens.add({ targets: [t1, t2, linha], alpha: 0, delay: 2500, duration: 400 });
      this.tweens.add({ targets: cima, y: -faixa, delay: 2600, duration: 300 });
      this.tweens.add({ targets: baixo, y: h, delay: 2600, duration: 300, onComplete: () => { if (this.cartaoObjs !== meus) return; meus.forEach(o => o.destroy()); this.cartaoObjs = null; } });   // outro cartão já entrou no lugar: não mexe nele
    }

    // empurrão de zoom na câmera (entrada de chefe)
    socoZoom(mais) {
      const cam = this.cameras.main, z = this.zoomBase || cam.zoom;
      this.tweens.add({ targets: cam, zoom: z * (1 + mais), duration: 140, yoyo: true, ease: 'Quad.Out', onComplete: () => { if (this.mode === 'play' && this.S.state !== 'dead') cam.setZoom(this.zoomBase || z); } });
    }

    onEvent(ev) {
      const cam = this.cameras.main, s = SOM();
      if (s) {
        const t = ev.type;
        if (t === 'shoot' && SONS[ev.kind]) s.tocar(SONS[ev.kind]);
        else if (t === 'hit') s.tocar('acerto');
        else if (t === 'kill') s.tocar(ev.kind === 'visagem' ? 'abate_visagem' : 'abate');
        else if (t === 'gem') s.tocar('alma');
        else if (t === 'levelup') s.tocar('nivel');
        else if (t === 'hurt') s.tocar('dano');
        else if (t === 'whistle') s.tocar('assobio');
        else if (t === 'blink') s.tocar('sumico');
        else if (t === 'charge') s.tocar('investida');
        else if (t === 'spit') s.tocar('cuspe');
        else if (t === 'moeda') s.tocar('moeda');
        else if (t === 'reviveu') s.tocar('bau');
        else if (t === 'cuspe_cobra') s.tocar('veneno');
        else if (t === 'poca') s.tocar('poca');
        else if (t === 'fogo_cai') s.tocar('fogo_cai');
        else if (t === 'pisca') s.tocar('pisca');
        else if (t === 'invoca') s.tocar('sumico');
        else if (t === 'fase2') s.tocar('boitata');
        else if (t === 'item') s.tocar(ev.kind === 'bau' ? 'bau' : 'item');
        else if (t === 'boss') s.tocar(ev.kind);
        else if (t === 'aviso') s.tocar(this.S.fase === 2 ? 'estouro' : 'aviso');
        else if (t === 'pororoca') s.tocar('pororoca');
        else if (t === 'arremesso' || t === 'pancada' || t === 'pisao' || t === 'rugido' || t === 'tronco' || t === 'neblina') s.tocar(t);
        else if (t === 'feitico') s.tocar(ev.key === 'reza' ? 'jaci' : ev.key === 'defumacao' ? 'curupira' : 'item');
        else if (t === 'estouro') s.tocar('estouro');
        else if (t === 'win') s.tocar('vitoria');
        else if (t === 'dead') s.tocar('derrota');
      }
      if (ev.type === 'banner') { if (!(ev.big && this.cartaoNoQuadro)) this.banner(ev.text, ev.big); }
      else if (ev.type === 'boss') {
        if (ev.kind === 'boitata') this.cartao('BOITATÁ', 'A cobra de fogo acordou. Apague o Boitatá para vencer a noite!', '#ffb347');
        else if (ev.kind === 'mapinguari') this.cartao('MAPINGUARI', 'O gigante de um olho só acordou. Fuja do pisão e dos troncos!', '#ff9a6a');
        else this.cartao('MATINTA PERERA', 'O assobio dela deixa os monstros mais rápidos. Derrote-a para ganhar o baú.', '#d6a6ff');
        cam.shake(450, 0.007); this.socoZoom(0.06);
      }
      else if (ev.type === 'aviso' && this.S.fase === 2) {
        this.cartao('ESTOURO DE QUEIXADAS!', 'Um paredão de porcos vai atravessar a mata ' + (ev.lado > 0 ? 'da esquerda para a direita' : 'da direita para a esquerda') + '. Procure uma brecha!', '#ffb0a0');
        cam.shake(3800, 0.002); this.ladoEstouro = ev.lado; this.estouroAte = (this.agora || 0) + 4200;
      }
      else if (ev.type === 'aviso') { this.cartao('A POROROCA VEM AÍ!', 'O rio vai alagar metade da mata. Corra para longe da água!', '#8fe3ff'); cam.shake(2600, 0.0018); }
      else if (ev.type === 'estouro') cam.shake(900, 0.006);
      else if (ev.type === 'neblina') this.cartao('A NEBLINA FECHOU A MATA', 'A luz encolhe e os monstros surgem mais perto. Fique atento!', '#d8e4f0');
      else if (ev.type === 'pancada') { this.fxAnim('abate', ev.x, ev.y - 12, { s: 0.45, tint: 0xc8a878, alpha: 0.8 }); }
      else if (ev.type === 'pisao') {
        cam.shake(350, 0.012); this.segurar(60);
        if (this.pt) this.pt.terra.explode(this.leve ? 12 : 30, ev.x, ev.y);
        const m = this.maps.e.get(this.S.mapinguari && this.S.mapinguari.id);
        if (m) this.tweens.add({ targets: m, scaleY: m.scaleY * 0.86, duration: 90, yoyo: true });
      }
      else if (ev.type === 'rugido') { cam.shake(ev.forte ? 900 : 600, ev.forte ? 0.012 : 0.008); this.flashTela(0xff7a3a, ev.forte ? 0.35 : 0.2); this.socoZoom(0.04); if (!ev.forte) this.banner('RAAARGH! O rugido te deixou lenta!'); }
      else if (ev.type === 'tronco') cam.shake(150, 0.004);
      else if (ev.type === 'feitico') {
        const F = LM.FEITICOS[ev.key];
        this.banner(F ? F.nome + '!' : '', false);
        if (ev.key === 'banho') { this.flashTela(0x7cf6c0, 0.18); this.fxAnim('abate', ev.x, ev.y - 20, { s: 1.6, tint: 0xa8f0d0, alpha: 0.8 }); }
        else if (ev.key === 'reza') this.flashTela(0xffe08a, 0.25);
        else if (ev.key === 'defumacao') {
          cam.shake(250, 0.005);
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.fxAnim('abate', ev.x + Math.cos(a) * 110, ev.y + Math.sin(a) * 80 - 16, { s: 1.5, tint: 0xd8d8d8, alpha: 0.85, flip: i % 2 === 0 }); }
          const an = this.addW(this.add.image(ev.x, ev.y, 'anel').setDepth(5400).setTint(0xcfcfcf).setScale(0.5, 0.35).setAlpha(0.9));
          this.tweens.add({ targets: an, scaleX: 8, scaleY: 5.5, alpha: 0, duration: 520, ease: 'Quad.Out', onComplete: () => an.destroy() });
        }
      }
      else if (ev.type === 'esquiva') this.fxAnim('abate', ev.x, ev.y - 22, { s: 0.6, tint: 0xffffff, alpha: 0.8 });
      else if (ev.type === 'mapinguari_prep' && ev.atk === 'rugido') {
        const b = this.img('puff', ev.x, ev.y - 60).setDepth(5200).setTint(0xff9a6a).setAlpha(0.6).setScale(1.5);
        this.tweens.add({ targets: b, scale: 4, alpha: 0, duration: 520, onComplete: () => b.destroy() });
      }
      else if (ev.type === 'pororoca') cam.shake(1400, 0.005);
      else if (ev.type === 'reviveu') {
        const p = this.S.player; this.flashTela(0xffe08a, 0.5); cam.shake(300, 0.006);
        if (this.pt) this.pt.ouro.explode(60, p.x, p.y - 20);
        const anel = this.addW(this.add.image(p.x, p.y - 20, 'brilho').setDepth(7590).setTint(0xffe08a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5));
        this.tweens.add({ targets: anel, scale: 9, alpha: 0, duration: 600, onComplete: () => anel.destroy() });
        this.playPl(this.hk + '_parada', false);
      }
      else if (ev.type === 'pisca') {
        const b = this.img('puff', ev.x, ev.y - 20).setDepth(5200).setTint(0xbfe6ff).setAlpha(0.7).setScale(1.4);
        this.tweens.add({ targets: b, scale: 3, alpha: 0, duration: 380, onComplete: () => b.destroy() });
      }
      else if (ev.type === 'invoca') {
        const b = this.img('puff', ev.x, ev.y - 20).setDepth(5200).setTint(0xa855f7).setAlpha(0.8).setScale(2);
        this.tweens.add({ targets: b, scale: 4.5, alpha: 0, duration: 450, onComplete: () => b.destroy() });
      }
      else if (ev.type === 'poca') { if (this.pt) this.pt.veneno.explode(14, ev.x, ev.y); }
      else if (ev.type === 'fogo_cai') {
        const ex = this.fxAnim('explosao', ev.x, ev.y - 14, { s: 1.25 });
        if (this.pt) this.pt.fogo.explode(ex ? 5 : 14, ev.x, ev.y + 10);
        cam.shake(90, 0.0025);
      }
      else if (ev.type === 'explode') { this.fxAnim('explosao', ev.x, ev.y - 12, { s: 0.8 }); }
      else if (ev.type === 'fase2') { this.flashTela(0xff7a1a, 0.35); cam.shake(600, 0.01); this.socoZoom(0.05); }
      else if (ev.type === 'levelup') {
        const p = this.S.player;
        if (this.pt) this.pt.ouro.explode(30, p.x, p.y - 24);
        const anel = this.addW(this.add.image(p.x, p.y - 24, 'brilho').setDepth(7590).setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.4).setAlpha(1));
        this.tweens.add({ targets: anel, scale: 5, alpha: 0, duration: 450, ease: 'Quad.Out', onComplete: () => anel.destroy() });
        const coluna = this.addW(this.add.image(p.x, p.y + 6, 'feixe').setOrigin(0.5, 1).setDepth(7580).setTint(0xffe08a).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2, 0.2).setAlpha(0.95));
        this.tweens.add({ targets: coluna, scaleY: 3.4, scaleX: 2.4, alpha: 0, duration: 700, ease: 'Cubic.Out', onComplete: () => coluna.destroy() });
        const chao = this.addW(this.add.image(p.x, p.y + 2, 'anel').setDepth(-4640).setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6, 0.35));
        this.tweens.add({ targets: chao, scaleX: 3.2, scaleY: 1.8, alpha: 0, duration: 600, ease: 'Quad.Out', onComplete: () => chao.destroy() });
      }
      else if (ev.type === 'win') {
        const p = this.S.player;
        this.flashTela(0xffe08a, 0.4);
        if (this.pt) for (let i = 0; i < 3; i++) this.time.delayedCall(i * 220, () => this.pt.ouro.explode(40, p.x + (Math.random() - 0.5) * 80, p.y - 30 - Math.random() * 40));
      }
      else if (ev.type === 'hurt') { if (ev.dmg >= 14) this.segurar(45); cam.shake(90, 0.004); this.flashTela(0xff2a2a, 0.22); if (this.plLock !== this.hk + '_morte') this.playPl(this.hk + '_dano', true); }
      else if (ev.type === 'shoot' && ev.kind === 'arpao' && this.hk === 'pescadora') { if (!this.plLock && !this.S.player.moving) this.playPl('pescadora_ataque', true); }
      else if (ev.type === 'shoot' && ev.kind === 'saia') {
        if (this.hk === 'dancarina' && !this.plLock) this.playPl('dancarina_ataque', true);     // a dançarina gira
        if (this.pt && !this.leve) { const p = this.S.player; this.pt.petala.explode(8, p.x, p.y - 14); }
      }
      else if (ev.type === 'hit') { if (ev.x !== undefined) { this.numeroDano(ev.x, ev.y, ev.dmg); if (Math.random() < 0.5) this.faisca(ev.x, ev.y); } }
      else if (ev.type === 'kill') {
        this.estourar(ev.kind, ev.x, ev.y);
        if (ev.kind === 'matinta' || ev.kind === 'boitata' || ev.kind === 'mapinguari') { this.segurar(240); cam.shake(650, 0.014); this.flashTela(0xffffff, 0.4); }
        if (ev.elite && this.pt) { this.pt.matinta.explode(26, ev.x, ev.y - 10); this.segurar(50); cam.shake(120, 0.004); }
        const fogo = ev.kind === 'boitata' || ev.kind === 'seg';
        const COR_ABATE = { porco: 0xd0b0e8, morcego: 0xc8b0ff, cobra: 0xd0ecb0, matinta: 0xd8a8ff, macaco: 0xd8c8b0, onca: 0xb8f0f0, mapinguari: 0xe0a080 };
        if (fogo && this.fxAnim('explosao', ev.x, ev.y - 16, { s: ev.kind === 'boitata' ? 2.4 : 1.1 })) { /* explosão animada */ }
        else if (!fogo && this.fxAnim('abate', ev.x, ev.y - 18, { s: ev.kind === 'mapinguari' ? 2.6 : ev.elite || ev.kind === 'matinta' ? 1.5 : 0.9, tint: COR_ABATE[ev.kind], alpha: 0.9, flip: Math.random() < 0.5 })) { /* fumaça animada */ }
        else if (this.sheets.fx_abate || this.sheets.fx_explosao) { /* passou do limite de efeitos na tela: sem fumaça desta vez */ }
        else if (this.textures.exists('img_fx_fumaca')) {
          const f = this.addW(this.add.image(ev.x, ev.y - 16, 'img_fx_fumaca').setDepth(5200).setAlpha(0.85).setScale(0.6));
          if (ev.kind === 'boitata' || ev.kind === 'seg') f.setTint(0xffa040);
          this.tweens.add({ targets: f, scale: 1.3, y: f.y - 18, alpha: 0, duration: 420, onComplete: () => f.destroy() });
        } else {
          const p = this.img('puff', ev.x, ev.y).setDepth(5200).setAlpha(0.7).setTint(ev.kind === 'visagem' ? 0x9fd3ec : 0xffffff);
          this.tweens.add({ targets: p, scale: 1.8, alpha: 0, duration: 260, onComplete: () => p.destroy() });
        }
      } else if (ev.type === 'whistle') {
        this.banner('Fiiiiiu! Os monstros ficaram agitados!');
        for (let i = 0; i < 5; i++) {
          const n = this.img('nota', ev.x + (i - 2) * 14, ev.y - 30).setDepth(7000);
          this.tweens.add({ targets: n, y: n.y - 60 - i * 6, x: n.x + (Math.random() - 0.5) * 40, alpha: 0, duration: 1400, delay: i * 90, onComplete: () => n.destroy() });
        }
      } else if (ev.type === 'blink') {
        const b = this.img('puff', ev.x, ev.y - 20).setDepth(5200).setTint(0xa855f7).setAlpha(0.8).setScale(2);
        this.tweens.add({ targets: b, scale: 4, alpha: 0, duration: 420, onComplete: () => b.destroy() });
      } else if (ev.type === 'spit') cam.shake(140, 0.003);
      else if (ev.type === 'dead') {
        cam.shake(300, 0.01); this.playPl(this.hk + '_morte', true);
        this.tweens.add({ targets: cam, zoom: (this.zoomBase || cam.zoom) * 1.3, duration: 1400, ease: 'Sine.InOut' });
        // o mundo perde a cor aos poucos (só onde o navegador usa WebGL)
        if (cam.postFX && cam.postFX.addColorMatrix) {
          const cm = cam.postFX.addColorMatrix(), alvo = { v: 0 };
          this.tweens.add({ targets: alvo, v: 0.85, duration: 1400, onUpdate: () => cm.grayscale(alvo.v) });
        }
      }
      else if (ev.type === 'item') this.flashTela(ev.kind === 'tacaca' ? 0xffd84a : ev.kind === 'muiraquita' ? 0x6aa63a : 0xa855f7, 0.25);
    }

    drawLights(time) {
      const S = this.S, cam = this.cameras.main, v = cam.worldView, z = cam.zoom, rt = this.escuro, st = this.carimbo;
      rt.clear();
      const nb = S.neblina || 0;
      rt.fill(0x030b14, S.boss && S.boss.kind === 'boitata' ? 0.42 : S.fase === 2 ? 0.6 + 0.1 * nb : 0.55);     // escuro azul-esverdeado da noite na mata
      let n = 0;
      const max = this.leve ? 14 : 30;                 // cada luz custa um desenho; no modo leve, menos luzes
      const luz = (x, y, raio, forca) => {
        if (n >= max) return;
        if (x < v.x - raio || x > v.right + raio || y < v.y - raio || y > v.bottom + raio) return;
        st.setPosition((x - v.x) * z, (y - v.y) * z).setScale(raio * z / 128).setAlpha(forca);
        rt.erase(st); n++;
      };
      const p = S.player;
      // primeiro as luzes que importam para jogar: a Pescadora, os chefes e os avisos de perigo
      luz(p.x, p.y - 20, (230 + Math.sin(time / 300) * 6 + Math.sin(time / 47) * 3 + Math.sin(time / 83) * 2) * (1 - 0.38 * nb), 1);   // lamparina da heroína, tremulando (a neblina encolhe)
      for (const e of S.enemies) {
        if (e.kind === 'boitata') luz(e.x, e.y, (e.fase2 ? 300 : 260) + Math.sin(time / 61) * 14, 1);
        else if (e.kind === 'matinta') luz(e.x, e.y, 90, 0.5);
        else if (e.kind === 'mapinguari') luz(e.x, e.y - 40, (e.atk ? 170 : 130) + Math.sin(time / 90) * 8, 0.75);
      }
      for (const c of S.chuvas) luz(c.x, c.y, c.r * 1.8, 0.45 + 0.4 * (c.t / c.dur));
      for (const f of S.eprojs) if (f.kind !== 'castanha' && f.kind !== 'tronco') luz(f.kind === 'veneno' ? f.tx : f.x, f.kind === 'veneno' ? f.ty : f.y, f.kind === 'veneno' ? 50 : 60, 0.6);
      for (const q of S.pocas) luz(q.x, q.y, q.r * 1.5, 0.4);
      for (const g of S.gems) if (g.special) luz(g.x, g.y, 70, 0.8);
      for (const e of S.enemies) if (e.kind === 'seg' && e.idx % 3 === 0) luz(e.x, e.y, 120, 0.8);
      for (const e of S.effects) if (e.kind === 'fogo') luz(e.x, e.y, e.r * (2.4 + 0.15 * Math.sin(time / 53 + e.x)), 0.9);
      for (const e of S.effects) if (e.kind === 'jaci') luz(e.x, e.y, e.r * 2.6, e.life / e.max);
      for (const o of S.orbs) luz(o.x, o.y - 14, 70, 0.8);
      for (const e of S.enemies) if (e.elite) luz(e.x, e.y - 10, 70, 0.45);
      for (const pr of S.projs) if (pr.kind === 'boto') luz(pr.x, pr.y, 55, 0.6);
      let k = 0; for (const g of S.gems) { if (g.special) continue; if (k++ > 8) break; luz(g.x, g.y - 4, 26, 0.55); }

    }

    // névoa da Mata Fechada e brilhos de lua no rio (poucos sprites, reaproveitados)
    atualizarAmbiente(time, dt) {
      const S = this.S, cam = this.cameras.main, nb = S.neblina || 0;
      if (this.nevoa) {
        this.nevoa.setVisible(nb > 0.01);
        if (nb > 0.01) { this.nevoa.setAlpha(0.36 * nb); this.nevoa.tilePositionX = cam.scrollX * 0.25 + time * 0.006; this.nevoa.tilePositionY = cam.scrollY * 0.25 + time * 0.002; }
      }
      if (this.brilhosRio) {
        const v = cam.worldView, R = CFG.RIVER, ver = v.x < R;
        this.brilhosRio.forEach((b, i) => {
          if (!ver || (this.leve && i >= 6)) { b.setVisible(false); return; }
          b.y += dt * 14;
          if (b.y < v.y - 20 || b.y > v.bottom + 20 || !b.visible) { b.setPosition(10 + Math.random() * (R - 30), v.y + Math.random() * v.height); b.ph = Math.random() * 6; }
          const s = Math.max(0, Math.sin(time / 380 + b.ph));
          b.setVisible(true).setAlpha(0.08 + 0.6 * s * s * s * s).setScale(0.28 + 0.25 * s, 0.12 + 0.08 * s);
        });
      }
    }

    numeroDano(x, y, dmg) {
      if (dmg < 6) return;
      const agora = this.agora || 0;
      if (agora - (this.numT || 0) > 100) { this.numT = agora; this.numN = 0; }
      if (++this.numN > (this.leve ? 3 : 7)) return;          // cada número novo redesenha um texto: limita por instante
      const grande = dmg >= 40, pool = grande ? (this.numerosG = this.numerosG || []) : this.numeros;
      let t = pool.find(o => !o.visible);
      if (!t) { if (pool.length >= (grande ? 10 : 22)) return; t = this.addW(this.add.text(0, 0, '', TXT(grande ? 17 : 13, grande ? '#ffd84a' : '#ffffff')).setOrigin(0.5).setDepth(7500)); pool.push(t); }
      t.setText(String(dmg)).setPosition(x + (Math.random() - 0.5) * 14, y - 30).setVisible(true).setAlpha(1).setScale(1.3);
      this.tweens.killTweensOf(t);
      this.tweens.add({ targets: t, y: t.y - 26, scale: 1, duration: 260, ease: 'Back.Out' });
      this.tweens.add({ targets: t, alpha: 0, delay: 320, duration: 260, onComplete: () => t.setVisible(false) });
    }

    faisca(x, y) {
      let f = this.faiscas.find(o => !o.visible);
      if (!f) {
        if (this.faiscas.length >= 24) return;
        f = this.addW(this.add.image(0, 0, this.tex('fx_faisca') === 'fx_faisca' ? 'puff' : this.tex('fx_faisca')).setDepth(7400).setBlendMode(Phaser.BlendModes.ADD));
        this.faiscas.push(f);
      }
      f.setPosition(x + (Math.random() - 0.5) * 10, y - 18 + (Math.random() - 0.5) * 10).setVisible(true).setAlpha(1).setScale(0.5).setRotation(Math.random() * 6);
      this.tweens.killTweensOf(f);
      this.tweens.add({ targets: f, scale: 1, alpha: 0, duration: 180, onComplete: () => f.setVisible(false) });
    }

    flashTela(color, a) {
      this.tintTela.setFillStyle(color, a);
      this.tweens.killTweensOf(this.tintTela);
      this.tweens.add({ targets: this.tintTela, fillAlpha: 0, duration: 250 });
    }

    sync(list, map, make, upd) {
      const seen = this._seen; seen.clear();
      for (const o of list) {
        let sp = map.get(o.id);
        if (!sp) { sp = make(o); map.set(o.id, sp); }
        upd(sp, o); seen.add(o.id);
      }
      for (const [id, sp] of map) if (!seen.has(id)) { sp.destroy(); map.delete(id); }
    }

    // como o sync, mas quem sai da tela vai para um estoque e é reaproveitado (criar e destruir milhares de sprites pesa)
    syncPool(list, map, chave, make, upd, reset) {
      const seen = this._seen; seen.clear();
      for (const o of list) {
        let sp = map.get(o.id);
        if (!sp) {
          const k = chave(o), est = k && this.estoque[k];
          sp = est && est.length ? est.pop() : null;
          if (sp) { sp.setVisible(true); if (sp.anims && sp.anims.isPaused) sp.anims.resume(); if (reset) reset(sp, o); }
          else { sp = make(o); sp.chaveEstoque = k; }
          map.set(o.id, sp);
        }
        upd(sp, o); seen.add(o.id);
      }
      for (const [id, sp] of map) {
        if (seen.has(id)) continue;
        map.delete(id);
        const k = sp.chaveEstoque, est = k && (this.estoque[k] || (this.estoque[k] = []));
        if (est && est.length < 150) { sp.setVisible(false); if (sp.aura) sp.aura.setVisible(false); if (sp.anims && sp.anims.isPlaying) sp.anims.pause(); est.push(sp); }
        else { if (sp.aura) sp.aura.destroy(); sp.destroy(); }
      }
    }

    // efeito animado (folha de quadros do SpriteCook), sempre com limite e reaproveitando sprites
    fxAnim(k, x, y, o) {
      const c = this.sheets && this.sheets['fx_' + k];
      if (!c) return null;
      o = o || {};
      const pool = this.fxPools[k] || (this.fxPools[k] = []);
      const lim = Math.max(2, Math.round((FX_LIMITE[k] || 16) * (this.leve ? 0.4 : 1)));
      let sp = null, vivos = 0;
      for (const s of pool) { if (s.visible) vivos++; else if (!sp) sp = s; }
      if (vivos >= lim) return null;
      if (!sp) { sp = this.addW(this.add.sprite(0, 0, 'sh_fx_' + k)); sp.on('animationcomplete', () => sp.setVisible(false)); pool.push(sp); }
      const esc = (o.s || 1) * c.scale;
      sp.setVisible(true).setPosition(x, y).setDepth(o.depth || 5200).setRotation(o.rot || 0).setAlpha(o.alpha === undefined ? 1 : o.alpha)
        .setScale(esc, esc).setFlipX(!!o.flip).setBlendMode(o.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
      if (o.tint) sp.setTint(o.tint); else sp.clearTint();
      sp.play('a_fx_' + k);
      return sp;
    }

    // efeito parado que vive pouco tempo e treme (raio do poraquê), também reaproveitado
    fxRapido(key, x, y, vida, o) {
      const pool = this.fxPools[key] || (this.fxPools[key] = []);
      let sp = pool.find(s => !s.visible);
      if (!sp) { if (pool.length >= (this.leve ? 16 : 40)) return null; sp = this.addW(this.add.image(0, 0, key)); pool.push(sp); }
      sp.setVisible(true).setPosition(x, y).setDepth(o.depth || 5400).setRotation(o.rot || 0).setScale(o.sx || 1, o.sy || 1).setAlpha(1)
        .setBlendMode(Phaser.BlendModes.ADD);
      sp.vida = vida; sp.vidaMax = vida; sp.sy0 = o.sy || 1; sp.troca = 0;
      this.fxVivos.push(sp);
      return sp;
    }
    atualizarFx(dt) {
      const v = this.fxVivos;
      for (let i = v.length - 1; i >= 0; i--) {
        const sp = v[i];
        sp.vida -= dt;
        if (sp.vida <= 0) { sp.setVisible(false); v[i] = v[v.length - 1]; v.pop(); continue; }
        sp.troca -= dt;
        if (sp.troca <= 0) {                       // o raio muda de forma a cada 50 ms
          sp.troca = 0.05;
          sp.setFlipX(Math.random() < 0.5).setFlipY(Math.random() < 0.5).setScale(sp.scaleX, sp.sy0 * (0.75 + Math.random() * 0.5));
        }
        sp.setAlpha(Math.min(1, (sp.vida / sp.vidaMax) * 1.6) * (0.75 + Math.random() * 0.25));
      }
    }

    syncAll(time) {
      const S = this.S, p = S.player, M = this.maps;
      // jogadora
      if (this.plSheet) {
        this.pl.setPosition(p.x, p.y + 9).setDepth(p.y).setFlipX(p.face < 0);
        if (!this.plLock) this.playPl(this.hk + (p.moving ? '_andando' : '_parada'));
      } else this.pl.setPosition(p.x, p.y - 20 + (p.moving ? Math.abs(Math.sin(time / 90)) * -3 : 0)).setDepth(p.y).setFlipX(p.face < 0);
      this.pl.setAlpha(p.inv > 0 && !(p.reza > 0) ? 0.55 + 0.45 * Math.sin(time / 30) : 1);
      if (p.reza > 0 || this.escudo) {
        if (!this.escudo) this.escudo = this.addW(this.add.image(0, 0, 'anel').setDepth(5455).setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD));
        this.escudo.setVisible(p.reza > 0);
        if (p.reza > 0) this.escudo.setPosition(p.x, p.y - 22).setScale(1.5 + 0.08 * Math.sin(time / 90)).setAlpha(Math.min(1, p.reza * 2) * 0.9);
      }
      if (p.inWater) this.pl.setTint(0xa8d8ff); else this.pl.clearTint();
      this.sombra.setPosition(p.x, p.y + 6);
      this.luzQuente.setPosition(p.x, p.y - 4).setAlpha(0.15 + 0.03 * Math.sin(time / 47) + 0.02 * Math.sin(time / 83));

      // cheia da pororoca
      const fx = S.floodX, cheio = fx > CFG.RIVER + 2;
      this.cheia.setVisible(cheio).setX(fx - this.cheia.width); this.cheia.tilePositionY -= 0.6;
      this.espuma.setVisible(cheio).setX(fx + Math.sin(time / 200) * 3);
      if (S.whistle > 0 && !this.tweens.isTweening(this.tintTela)) this.tintTela.setFillStyle(0xa855f7, 0.1);
      else if (S.whistle <= 0 && !this.tweens.isTweening(this.tintTela)) this.tintTela.setFillStyle(0xa855f7, 0);

      // inimigos
      this.syncPool(S.enemies, M.e, o => o.kind + (o.elite ? '*' : ''), o => {
        const sp = this.img(o.kind, o.x, o.y); sp.nasceu = time;
        if (o.elite) sp.setScale(sp.scaleX * 1.4);      // assombrado: maior
        return sp;
      }, (sp, o) => {
        let y = o.y, flip = false, x = o.x;
        let a = (o.kind === 'visagem' ? 0.88 : 1) * Math.min(1, (time - sp.nasceu) / 300);   // surge da escuridão
        if (o.sumindo > 0) a *= o.sumindo / 0.5;                                             // visagem sumindo
        if (o.surge > 0) a *= 1 - o.surge / 0.35;                                            // e reaparecendo
        sp.setAlpha(a);
        if (o.kind === 'visagem') y += Math.sin(time / 260 + o.phase) * 4;
        if (o.prep > 0 || o.atk) x += Math.sin(time / 18) * (o.atk ? 3.5 : 2.5);              // porco cavando / Mapinguari preparando o golpe
        if (o.kind === 'morcego' && !this.sheets.morcego) { y += Math.sin(time / 70 + o.phase) * 3; sp.setScale(1, 0.8 + 0.2 * Math.abs(Math.sin(time / 70 + o.phase))); }
        if (o.kind === 'porco' || o.kind === 'matinta' || (o.kind === 'visagem' && this.sheets.visagem)) flip = o.face > 0;
        if (o.kind === 'cobra') flip = this.sheets.cobra ? o.face > 0 : o.face < 0;
        else if ((o.kind === 'macaco' || o.kind === 'onca' || o.kind === 'mapinguari') && this.sheets[o.kind]) flip = this.sheets[o.kind].faceLeft ? o.face > 0 : o.face < 0;
        if (o.kind === 'boitata') sp.setRotation(o.ang).setFlipY(!!this.sheets.boitata && Math.cos(o.ang) < 0);  // a cabeça não fica de cabeça para baixo
        if (o.kind === 'seg') sp.setRotation(this.sheets.seg ? Math.sin(time / 400 + o.idx) * 0.3 : time / 300 + o.idx).setScale((this.sheets.seg ? this.sheets.seg.scale : 1) * (1 - o.idx * 0.025));
        sp.setPosition(x, y - sp.displayHeight * 0.35).setFlipX(flip).setDepth(o.y);
        if (o.flash > 0) sp.setTintFill(0xffffff);
        else if (o.prep > 0 || o.rasante > 0 || o.atk) sp.setTint(0xff8a8a);
        else if (o.elite) sp.setTint(0xd8a8ff);
        if (o.elite) {
          if (!sp.aura) sp.aura = this.addW(this.add.image(0, 0, 'brilho').setBlendMode(Phaser.BlendModes.ADD).setTint(0xa855f7).setDepth(-4650));
          const pul = Math.sin(time / 170 + o.phase);
          sp.aura.setVisible(true).setPosition(o.x, o.y - 4).setScale(1.7 + 0.25 * pul, 0.85 + 0.12 * pul).setAlpha((this.leve ? 0.22 : 0.38) + 0.1 * pul);
        }
        else if (o.slow > 0) sp.setTint(0x9fd0ff);
        else if (o.tonto > 0) sp.setTint(0xfff0a0);
        else if (o.poison > 0) sp.setTint(0xb4f07a);
        else if (S.whistle > 0 && o.kind !== 'matinta' && o.kind !== 'boitata' && o.kind !== 'seg' && o.kind !== 'mapinguari') sp.setTint(0xe0b0ff);
        else sp.clearTint();
      }, (sp, o) => { sp.nasceu = time; sp.setAlpha(0).setRotation(0).setFlipY(false); });

      // rastros dos projéteis: uma linha curta atrás de cada um (um só desenho para todos; desligado no modo leve)
      const rr = this.rastros || (this.rastros = this.addW(this.add.graphics().setDepth(5490).setBlendMode(Phaser.BlendModes.ADD)));
      rr.clear();
      if (!this.leve) for (const o of S.projs) {
        const cor = o.kind === 'dardo' ? 0xb4f07a : o.kind === 'boto' ? 0x9fd8ff : o.lendario ? 0xffe08a : 0xfff3d0, c = o.kind === 'boto' ? 0.09 : 0.05;
        const x0 = o.x - o.vx * c, y0 = o.y - 10 - o.vy * c;
        rr.lineStyle(5, cor, 0.22).lineBetween(x0, y0, o.x, o.y - 10);
        rr.lineStyle(2, 0xffffff, 0.45).lineBetween(o.x - o.vx * c * 0.5, o.y - 10 - o.vy * c * 0.5, o.x, o.y - 10);
      }
      // projéteis da jogadora
      this.syncPool(S.projs, M.p, o => o.kind + (o.lendario ? 'L' : ''), o => { const sp = this.img(o.kind, o.x, o.y).setDepth(5500); if (o.lendario) sp.setTint(0xffe08a); return sp; }, (sp, o) => {
        sp.setPosition(o.x, o.y - 10).setRotation(o.kind === 'boto' ? o.ang + Math.PI : o.ang);
        if (o.kind === 'boto') sp.setFlipY(Math.cos(o.ang) > 0).setAlpha(0.85);
      });
      // bolas de fogo do Boitatá
      this.syncPool(S.eprojs, M.x, o => o.kind || 'bola', o => {
        const k = (o.kind === 'castanha' || o.kind === 'tronco') && this.textures.exists('img_' + o.kind) ? o.kind : 'bola';
        const sp = this.img(k, o.x, o.y).setDepth(5600);
        if (o.kind === 'veneno') sp.setTintFill(0x7cff4a).setScale(sp.scaleX * 0.8);
        else if (k === 'bola' && o.kind === 'castanha') sp.setTint(0x8a5a2a).setScale(sp.scaleX * 0.6);
        else if (k === 'bola' && o.kind === 'tronco') sp.setTint(0x6a4a2a).setScale(sp.scaleX * 1.4);
        return sp;
      }, (sp, o) => sp.setPosition(o.x, o.y - 10 - (o.h || 0)).setRotation(o.kind === 'tronco' ? time / 70 * Math.sign(o.vx || 1) : o.kind === 'castanha' ? time / 45 : time / 80));
      // poças de veneno borbulhando (animação do SpriteCook)
      const cp = this.sheets.fx_poca;
      if (cp) this.syncPool(S.pocas, M.q, () => 'poca', q => this.addW(this.add.sprite(q.x, q.y, 'sh_fx_poca').setDepth(-4790).play('a_fx_poca')),
        (sp, q) => sp.setPosition(q.x, q.y).setScale(q.r * 2.2 / cp.cw, q.r * 2.2 / cp.cw * 0.8).setAlpha(Math.min(1, q.life) * 0.85));
      this.desenharAvisos(time);

      // efeitos
      this.sync(S.effects, M.f, o => this.makeEffect(o), (sp, o) => {
        const k = o.life / o.max;
        if (o.kind === 'rede') {
          // a rede voa da Pescadora até o alvo, abrindo e girando, e depois some
          const u = 1 - k, voo = Math.min(1, u / 0.25), base = sp.texture.key === 'img_fx_rede' ? 60 : 118;
          const x = (o.ox === undefined ? o.x : o.ox + (o.x - o.ox) * voo), y = (o.oy === undefined ? o.y : o.oy + (o.y - o.oy) * voo) - Math.sin(voo * Math.PI) * 40;
          sp.setPosition(x, y).setScale((o.r * 2 / base) * (0.25 + 0.75 * voo)).setRotation(voo * 3).setAlpha(u > 0.6 ? (1 - u) / 0.4 : 1);
        } else if (o.kind === 'tercado') {
          const u = 1 - k;
          if (sp.texture.key === 'img_fx_golpe') {
            sp.setRotation(o.dir * (-0.9 + u * 1.5)).setAlpha(Math.min(1, k * 2.2)).setScale(o.range * 1.6 / 64 * (0.85 + 0.25 * u));
          } else sp.setAlpha(k).setScale(o.range / 70 * (1.1 - 0.1 * k));
        }
        else if (o.kind === 'raio') {
          // choque do poraquê: um zigue-zague que treme a cada quadro (só quando não há a arte do raio)
          sp.clear();
          if (o.semDesenho) return;
          for (const [lw, cor, a] of [[7, 0x3fd8ff, 0.35], [3, 0xbff8ff, 0.9], [1.5, 0xffffff, 1]]) {
            sp.lineStyle(lw, cor, a * k).beginPath();
            o.pts.forEach((q, i) => {
              if (i === 0) { sp.moveTo(q.x, q.y); return; }
              const a0 = o.pts[i - 1], mx = (a0.x + q.x) / 2 + (Math.random() - 0.5) * 22, my = (a0.y + q.y) / 2 + (Math.random() - 0.5) * 22;
              sp.lineTo(mx, my); sp.lineTo(q.x, q.y);
            });
            sp.strokePath();
          }
        } else if (o.kind === 'jaci') {
          const u = 1 - k;
          sp.list[0].setAlpha(k).setScale((o.r / 16) * (1 - u * 0.7), 7);      // feixe de luar
          sp.list[1].setAlpha(k).setScale((o.r / 22) * (0.6 + u * 0.6));        // clarão no chão
          if (sp.list[2]) sp.list[2].setAlpha(k).setScale((o.r / 32) * (0.5 + u * 1.4), (o.r / 32) * (0.3 + u * 0.85));   // anel se abrindo
        } else if (o.kind === 'onda') {
          const u = 1 - k, r = o.r * (0.25 + 0.75 * Math.sqrt(u));
          sp.clear().fillStyle(0x8fe07a, 0.16 * k).fillCircle(o.x, o.y, r).lineStyle(10, 0x9fe87a, 0.9 * k).strokeCircle(o.x, o.y, r).lineStyle(3, 0xffffff, 0.9 * k).strokeCircle(o.x, o.y, r - 4);
          const giro = u * 5.5;                        // redemoinho: arcos de vento girando
          for (let i = 0; i < 5; i++) {
            const a0 = giro + i * Math.PI * 0.4;
            sp.lineStyle(3, 0xeaffe0, 0.75 * k).beginPath(); sp.arc(o.x, o.y, r * 0.7, a0, a0 + 0.75); sp.strokePath();
            sp.lineStyle(2, 0xc8f0b0, 0.5 * k).beginPath(); sp.arc(o.x, o.y, r * 0.42, -a0 * 1.3, -a0 * 1.3 + 0.6); sp.strokePath();
          }
        } else if (o.kind === 'saia' && sp.type === 'Image') {
          // saia rodada: o disco de tecido gira e se abre em volta da dançarina
          if (o.atraso > 0) { sp.setVisible(false); return; }
          const a = Math.min(1, k * 2.6), p = this.S.player;
          sp.setVisible(true).setPosition(p.x, p.y - 6).setScale(Math.max(0.05, o.raio * 2 / 150)).setRotation(time / 90).setAlpha(0.8 * a);
        } else if (o.kind === 'saia') {
          sp.clear();
          if (o.atraso > 0) return;
          const a = Math.min(1, k * 2.6), rot = time / 140, cores = [0xff4a5a, 0xffd84a, 0x5ee07a], R = o.raio, cy = o.y - 8;
          for (let i = 0; i < 6; i++) {
            sp.lineStyle(o.lendaria ? 10 : 7, cores[i % 3], 0.85 * a).beginPath();
            sp.arc(o.x, cy, R, rot + i * Math.PI / 3, rot + (i + 1) * Math.PI / 3 - 0.14); sp.strokePath();
          }
          sp.lineStyle(2, 0xffffff, 0.65 * a).strokeCircle(o.x, cy, Math.max(1, R - 6));
        } else if (o.kind === 'giro') {
          const u = 1 - k, p = this.S.player;
          sp.setPosition(p.x, p.y - 8).setRotation(u * Math.PI * 2.2).setAlpha(Math.min(1, k * 2.5));
        }
        else if (o.kind === 'fogo') { sp.setAlpha(Math.min(1, k * 3)); sp.list.forEach((c, i) => { if (i > 0) c.setScale(1, 0.85 + 0.25 * Math.abs(Math.sin(time / 110 + i))); }); }
      });

      // luzes da reza
      this.sync(S.orbs, M.o, o => this.img('luz', o.x, o.y).setDepth(6000).setBlendMode(Phaser.BlendModes.ADD), (sp, o) => sp.setPosition(o.x, o.y - 14));

      // almas e baú
      this.syncPool(S.gems, M.g, o => (o.special ? null : o.moeda ? (o.moeda >= 5 ? 'moedaG' : 'moeda') : 'alma'), o => this.makeGem(o), (sp, o) => sp.setPosition(o.x, o.y - 4 + Math.sin(time / 200 + o.id) * 2));
    }

    // avisos no chão: linha da investida, alvo do cuspe, poças de veneno, chuva de fogo; e a vida dos assombrados
    desenharAvisos(time) {
      const S = this.S, g = this.avisos, b = this.barras, pulso = 0.6 + 0.4 * Math.sin(time / 90);
      g.clear(); b.clear();
      const pocaAnimada = !!this.sheets.fx_poca;
      for (const q of S.pocas) {
        const f = Math.min(1, q.life);                       // some no último segundo
        if (!pocaAnimada) g.fillStyle(0x3fbf3a, 0.38 * f).fillEllipse(q.x, q.y, q.r * 2, q.r * 1.3);
        g.lineStyle(2, 0x8cff5a, (pocaAnimada ? 0.3 : 0.6) * f).strokeEllipse(q.x, q.y, q.r * 2, q.r * 1.3);
      }
      for (const e of S.enemies) {
        if (e.prep > 0) {
          const x2 = e.x + e.cvx * 0.55, y2 = e.y + e.cvy * 0.55, ang = Math.atan2(e.cvy, e.cvx);
          g.lineStyle(7, 0xff3030, 0.35 * pulso).lineBetween(e.x, e.y, x2, y2);
          g.lineStyle(2, 0xffb0a0, 0.7 * pulso).lineBetween(e.x, e.y, x2, y2);
          g.fillStyle(0xff3030, 0.6 * pulso).fillTriangle(x2 + Math.cos(ang) * 12, y2 + Math.sin(ang) * 12, x2 + Math.cos(ang + 2.5) * 10, y2 + Math.sin(ang + 2.5) * 10, x2 + Math.cos(ang - 2.5) * 10, y2 + Math.sin(ang - 2.5) * 10);
        }
        if (e.elite && e.hp < e.maxHp) {
          const w = 44, x = e.x - w / 2, y = e.y - e.r * 2.6 - 10;
          b.fillStyle(0x000000, 0.6).fillRect(x - 1, y - 1, w + 2, 6);
          b.fillStyle(0xc58aff, 1).fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 4);
        }
      }
      for (const f of S.eprojs) if (f.kind === 'veneno') {
        const u = Math.min(1, f.t / f.dur);
        g.lineStyle(2, 0x8cff5a, 0.8).strokeEllipse(f.tx, f.ty, 76, 50);
        g.fillStyle(0x8cff5a, 0.12 + 0.25 * u).fillEllipse(f.tx, f.ty, 76 * u, 50 * u);
      }
      for (const c of S.chuvas) {
        const u = Math.min(1, c.t / c.dur);
        g.lineStyle(3, 0xff6a2a, 0.9).strokeCircle(c.x, c.y, c.r);
        g.fillStyle(0xff4a1a, 0.15 + 0.35 * u).fillCircle(c.x, c.y, c.r * u);
      }
      // onda de terra do pisão: um anel que cresce (quem está na borda leva dano)
      for (const o of S.ondas) {
        if (o.r <= 0) continue;
        const f = 1 - o.r / o.max;
        g.lineStyle(16, 0x6a4a2a, 0.55 * f + 0.2).strokeEllipse(o.x, o.y, o.r * 2, o.r * 1.6);
        g.lineStyle(4, 0xffc070, 0.8 * f + 0.2).strokeEllipse(o.x, o.y, o.r * 2, o.r * 1.6);
      }
      const M = S.mapinguari;
      if (M && M.atk === 'pisao') {               // o pisão vai sair: mostra até onde a onda chega
        g.lineStyle(3, 0xff6a2a, 0.5 * pulso).strokeEllipse(M.x, M.y, (M.fase2 ? 300 : 250) * 2, (M.fase2 ? 300 : 250) * 1.6);
        g.fillStyle(0xff4a1a, 0.12 * pulso).fillEllipse(M.x, M.y, 120, 90);
      } else if (M && M.atk === 'tronco') {       // linha por onde o tronco vai rolar
        const n = M.fase2 ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const a = M.mira + (i - (n - 1) / 2) * 0.32, x2 = M.x + Math.cos(a) * 420, y2 = M.y + Math.sin(a) * 420;
          g.lineStyle(10, 0xff3030, 0.25 * pulso).lineBetween(M.x, M.y, x2, y2);
          g.lineStyle(2, 0xffb0a0, 0.6 * pulso).lineBetween(M.x, M.y, x2, y2);
        }
      }
    }

    makeGem(o) {
      if (o.moeda) return this.addW(this.add.image(o.x, o.y, 'moeda').setDepth(-3950).setScale(o.moeda >= 5 ? 2 : 1.4));
      if (!o.special) return this.img('alma', o.x, o.y).setDepth(-4000);
      const glow = this.add.image(0, 6, 'brilho').setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setAlpha(0.55)
        .setTint(o.special === 'muiraquita' ? 0x6aa63a : o.special === 'tacaca' ? 0xffd84a : 0xa855f7);
      const ic = this.add.image(0, 0, this.tex(o.special));
      this.uiCam.ignore(glow); this.uiCam.ignore(ic);
      this.tweens.add({ targets: glow, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 });
      return this.addW(this.add.container(o.x, o.y, [glow, ic]).setDepth(-3900));
    }

    // setas na borda da tela para itens e chefes fora da vista
    drawMarkers(time) {
      const S = this.S, cam = this.cameras.main, v = cam.worldView, z = cam.zoom;
      const w = this.scale.width, h = this.scale.height, g = this.setas;
      g.clear();
      const alvos = [];
      for (const o of S.gems) if (o.special) alvos.push({ x: o.x, y: o.y, k: o.special, cor: o.special === 'muiraquita' ? 0x6aa63a : o.special === 'tacaca' ? 0xffd84a : 0xa855f7 });
      if (S.boss && !S.boss.dead) alvos.push({ x: S.boss.x, y: S.boss.y, k: S.boss.kind === 'boitata' ? 'seg' : 'matinta', cor: 0xff4040, chefe: true });
      let n = 0;
      for (const a of alvos) {
        if (a.x > v.x && a.x < v.right && a.y > v.y && a.y < v.bottom) continue;
        const sx = (a.x - v.x) * z, sy = (a.y - v.y) * z, cx = w / 2, cy = h / 2 + 20;
        const dx = sx - cx, dy = sy - cy;
        const t = Math.min((w / 2 - 30) / Math.abs(dx || 1e-6), (h / 2 - 70) / Math.abs(dy || 1e-6));
        const px = cx + dx * t, py = cy + dy * t, ang = Math.atan2(dy, dx);
        const pulse = 1 + 0.12 * Math.sin(time / 180);
        g.fillStyle(0x000000, 0.55).fillCircle(px, py, 21 * pulse);
        g.lineStyle(3, a.cor, 1).strokeCircle(px, py, 21 * pulse);
        const tx = px + Math.cos(ang) * 30, ty = py + Math.sin(ang) * 30;
        g.fillStyle(a.cor, 1).fillTriangle(
          tx + Math.cos(ang) * 9, ty + Math.sin(ang) * 9,
          tx + Math.cos(ang + 2.4) * 9, ty + Math.sin(ang + 2.4) * 9,
          tx + Math.cos(ang - 2.4) * 9, ty + Math.sin(ang - 2.4) * 9);
        let ic = this.icones[n];
        if (!ic) { ic = this.addU(this.add.image(0, 0, 'alma')); this.icones.push(ic); }
        const key = this.tex(a.k);
        if (ic.texture.key !== key) ic.setTexture(key);
        const alvoH = 26;
        ic.setVisible(true).setPosition(px, py).setScale(alvoH / Math.max(ic.frame.height, ic.frame.width));
        n++;
      }
      for (let i = n; i < this.icones.length; i++) this.icones[i].setVisible(false);
    }

    makeEffect(o) {
      if (o.kind === 'rede') {
        const key = this.textures.exists('img_fx_rede') ? 'img_fx_rede' : 'rede';
        return this.addW(this.add.image(o.ox === undefined ? o.x : o.ox, o.oy === undefined ? o.y : o.oy, key).setDepth(5000));
      }
      if (o.kind === 'tercado') {
        if (this.textures.exists('img_fx_golpe')) return this.addW(this.add.image(o.x, o.y - 18, 'img_fx_golpe').setDepth(5001).setFlipX(o.dir > 0).setBlendMode(Phaser.BlendModes.ADD));
        return this.img('golpe', o.x, o.y - 14).setDepth(5001).setFlipX(o.dir < 0);
      }
      if (o.kind === 'raio') {
        if (this.pt) o.pts.forEach((q, i) => { if (i) this.pt.choque.explode(this.leve ? 2 : 5, q.x, q.y); });
        if (this.textures.exists('img_fx_raio')) {
          const L = window.LM_PICS && window.LM_PICS.fx_raio, cw = (L && L.cw) || 128, ch = (L && L.ch) || 32;
          for (let i = 1; i < o.pts.length; i++) {
            const a = o.pts[i - 1], b = o.pts[i], len = Math.hypot(b.x - a.x, b.y - a.y);
            this.fxRapido('img_fx_raio', (a.x + b.x) / 2, (a.y + b.y) / 2, o.life, { rot: Math.atan2(b.y - a.y, b.x - a.x), sx: (len + 10) / cw, sy: 22 / ch });
          }
          o.semDesenho = true;
        }
        return this.addW(this.add.graphics().setDepth(5400).setBlendMode(Phaser.BlendModes.ADD));
      }
      if (o.kind === 'jaci') {
        if (this.pt) this.pt.lua.explode(14, o.x, o.y);
        const feixe = this.add.image(0, 0, 'feixe').setOrigin(0.5, 1).setTint(0xcfe8ff).setBlendMode(Phaser.BlendModes.ADD).setScale(o.r / 16, 7);
        const chao = this.add.image(0, -4, 'brilho').setTint(0xe8f4ff).setBlendMode(Phaser.BlendModes.ADD).setScale(o.r / 22 * 0.6, o.r / 22 * 0.3);
        const anel = this.add.image(0, -4, 'anel').setTint(0xcfe8ff).setBlendMode(Phaser.BlendModes.ADD).setScale(o.r / 32 * 0.5, o.r / 32 * 0.3);
        [feixe, chao, anel].forEach(k => this.uiCam.ignore(k));
        return this.addW(this.add.container(o.x, o.y, [feixe, chao, anel]).setDepth(5450));
      }
      if (o.kind === 'onda') {
        if (this.pt) this.pt.folha.explode(26, o.x, o.y);
        return this.addW(this.add.graphics().setDepth(5350).setBlendMode(Phaser.BlendModes.ADD));
      }
      if (o.kind === 'saia' && this.textures.exists('img_saia_roda')) return this.addW(this.add.image(o.x, o.y, 'img_saia_roda').setDepth(-4620).setVisible(false));
      if (o.kind === 'saia') return this.addW(this.add.graphics().setDepth(5360).setBlendMode(Phaser.BlendModes.ADD));
      if (o.kind === 'giro') {
        const key = this.textures.exists('img_fx_golpe') ? 'img_fx_golpe' : 'golpe', esc = o.range * 1.5 / 64;
        const a = this.add.image(o.range * 0.5, 0, key).setScale(esc).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe8a0);
        const b = this.add.image(-o.range * 0.5, 0, key).setScale(esc).setFlipX(true).setFlipY(true).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe8a0);
        [a, b].forEach(k => this.uiCam.ignore(k));
        return this.addW(this.add.container(o.x, o.y, [a, b]).setDepth(5001));
      }
      // fogo de lamparina: brilho + chamas
      const glow = this.add.image(0, 0, 'brilho').setTint(0xff7a1a).setBlendMode(Phaser.BlendModes.ADD).setScale(o.r / 26).setAlpha(0.7);
      const kids = [glow];
      const n = o.r > 45 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        kids.push(this.add.image(Math.cos(a) * o.r * 0.45, Math.sin(a) * o.r * 0.3 - 8, this.tex('fogo')).setOrigin(0.5, 1));
      }
      kids.forEach(k => this.uiCam.ignore(k));
      return this.addW(this.add.container(o.x, o.y, kids).setDepth(-4500));
    }
  }

  // modo de teste: a página que mostra o jogo pode pedir para avançar o tempo (usado só para conferir as artes)
  function modoTeste(game) {
    if (!window.addEventListener) return;
    window.addEventListener('message', e => {
      const m = e.data && e.data.lmTeste;
      if (!m) return;
      const sc = game.scene.scenes[0];
      if (!sc || !sc.S) return;
      if (sc.mode === 'start') sc.startPlay(true);
      if (m.vida) sc.S.player.maxHp = sc.S.player.hp = m.vida;
      if (m.ima) sc.S.player.pickup = m.ima;
      if (m.armas) { sc.S.weapons = {}; for (const k in m.armas) sc.S.weapons[k] = { lvl: m.armas[k], cd: 0.1 }; }
      if (m.passivas) sc.S.passives = Object.assign({}, m.passivas);
      if (m.subir) sc.S.pending += m.subir;
      if (m.chefeVida && sc.S.boss) sc.S.boss.hp = sc.S.boss.maxHp * m.chefeVida;
      if (m.ir !== undefined) { sc.S.t = m.ir; }
      if (m.escolha !== undefined && sc.S.state === 'levelup' && sc.painel) sc.escolher(m.escolha);
      let t = sc._tTeste = Math.max(sc._tTeste || 0, game.loop.now || performance.now());   // o relógio do teste só anda para frente
      const passos = Math.min(3600, Math.round((m.seg || 0) * 60));
      for (let i = 0; i < passos; i++) {
        t += 16.7;
        if (sc.S.state === 'levelup' && sc.painel) { if (m.parar) break; sc.escolher(0); }
        game.step(t, 16.7);
      }
      sc._tTeste = t;
      if (e.source) e.source.postMessage({ lmTesteOk: { t: Math.round(sc.S.t), nivel: sc.S.player.level, inimigos: sc.S.enemies.length, chefe: sc.S.boss ? sc.S.boss.kind : null, estado: sc.S.state, oferta: sc.S.state === 'levelup' ? (sc.S.offer || []).map(o => o.key) : null } }, '*');
    });
  }

  // teste visual automático (só numa página de teste que define LM_AUTOTESTE): roda as cenas sozinho, sem precisar de cliques
  function autoTeste(game) {
    const etapas = window.LM_AUTOTESTE;
    if (!Array.isArray(etapas)) return;
    const rotulo = document.createElement('div');
    rotulo.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;color:#fff;background:#000a;font:bold 16px monospace;padding:4px 8px;white-space:pre';
    document.body.appendChild(rotulo);
    let nome = '';
    setInterval(() => {                                    // fps real e quantos monstros estão vivos
      const sc = game.scene.scenes[0];
      rotulo.textContent = nome + '\nfps ' + Math.round(game.loop.actualFps) + (sc && sc.leve ? ' (modo leve)' : '') + ' | inimigos ' + (sc && sc.S ? sc.S.enemies.length + ' | almas ' + sc.S.gems.length + ' | tiros ' + (sc.S.projs.length + sc.S.eprojs.length) : 0);
    }, 500);
    let t = 0;
    for (const et of etapas) {
      setTimeout(() => { nome = et.nome; window.postMessage({ lmTeste: et.msg }, '*'); }, t);
      for (let k = 1; k <= (et.passos || 0); k++) setTimeout(() => window.postMessage({ lmTeste: { seg: et.passo || 0.15 } }, '*'), t + k * 400);
      t += et.duracao || 8000;
    }
  }

  window.startLendas = function () {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'jogo',
      backgroundColor: '#05040c',
      pixelArt: true,
      scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
      input: { activePointers: 3 },
      audio: { noAudio: true },
      scene: [Jogo],
    });
    modoTeste(game);
    if (window.LM_AUTOTESTE) setTimeout(() => autoTeste(game), 1500);   // só na página de teste
    return game;
  };
})();
