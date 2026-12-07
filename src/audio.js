// Lendas da Mata — som feito no código (Web Audio): efeitos e música de mata à noite.
// Nada de arquivo de áudio: cada som é montado com osciladores e ruído filtrado.
(function (root) {
  'use strict';
  const PENTA = [0, 3, 5, 7, 10];                          // lá menor pentatônica
  const nota = semi => 220 * Math.pow(2, semi / 12);       // 0 = lá (220 Hz)
  const BPM = 100;
  const DEZESSEIS = 60 / BPM / 4;                          // duração de uma semicolcheia

  // padrões de 16 passos (1 = toca)
  const CURIMBO = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0]; // tambor grave, levada de carimbó
  const TAPA =    [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]; // tapa no couro
  const BAIXO =   [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0];
  const RAIZES = [0, -2, -4, -5];                           // lá, sol, fá, mi (um por compasso)
  // cada fase tem sua música: a Beira do Rio é carimbó; a Mata Fechada é mais lenta, grave e misteriosa
  const ESTILOS = {
    1: { bpm: 100, raizes: RAIZES, escala: PENTA, curimbo: CURIMBO, tapa: TAPA, baixo: BAIXO, mel: 'triangle', dens: 0.32, zumbido: false },
    2: { bpm: 86, raizes: [-5, -5, -8, -7], escala: [0, 1, 5, 7, 8], curimbo: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
         tapa: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], baixo: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], mel: 'sine', dens: 0.2, zumbido: true },
  };

  class Som {
    constructor() {
      this.ctx = null;
      this.ligado = true;
      try { this.ligado = root.localStorage.getItem('lm_som') !== '0'; } catch (e) {}
      this.ultimo = {};
      this.combo = 0; this.comboT = -9;
      this.intensidade = 0;
      this.passo = 0; this.proxPasso = 0;
      this.musicaOn = false; this.timer = null;
      this.rnd = 7; this.estilo = 1;
    }

    estiloMusica(fase) { this.estilo = ESTILOS[fase] ? fase : 1; }

    // número pseudoaleatório previsível (a música soa igual a cada partida)
    acaso() { this.rnd = (this.rnd * 1103515245 + 12345) & 0x7fffffff; return this.rnd / 0x7fffffff; }

    init(ctx) {
      if (this.ctx) { if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume(); return; }
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!ctx && !AC) return;
      try { this.ctx = ctx || new AC(); } catch (e) { this.ctx = null; return; }
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = this.ligado ? 0.9 : 0;
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -16; this.comp.knee.value = 8; this.comp.ratio.value = 5;
      this.comp.attack.value = 0.004; this.comp.release.value = 0.2;
      this.master.connect(this.comp); this.comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.master);
      this.mus = c.createGain(); this.mus.gain.value = 0.34; this.mus.connect(this.master);
      // eco para a melodia
      this.eco = c.createDelay(1); this.eco.delayTime.value = DEZESSEIS * 3;
      this.ecoVolta = c.createGain(); this.ecoVolta.gain.value = 0.32;
      this.ecoSai = c.createGain(); this.ecoSai.gain.value = 0.5;
      this.eco.connect(this.ecoVolta); this.ecoVolta.connect(this.eco); this.eco.connect(this.ecoSai); this.ecoSai.connect(this.mus);
      // ruído branco reaproveitado por todos os sons
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = this.acaso() * 2 - 1;
      this.ruido = buf;
      if (root.document && root.document.addEventListener) {
        root.document.addEventListener('visibilitychange', () => {
          if (!this.ctx || !this.ctx.suspend) return;
          if (root.document.hidden) this.ctx.suspend(); else this.ctx.resume();
        });
      }
    }

    ligarDesligar() {
      this.ligado = !this.ligado;
      try { root.localStorage.setItem('lm_som', this.ligado ? '1' : '0'); } catch (e) {}
      if (this.ctx) this.master.gain.setTargetAtTime(this.ligado ? 0.9 : 0, this.ctx.currentTime, 0.05);
      return this.ligado;
    }

    abafar(sim) {                       // música mais baixa em pausa e escolhas de nível
      if (!this.ctx) return;
      this.mus.gain.setTargetAtTime(sim ? 0.12 : 0.34, this.ctx.currentTime, 0.2);
    }

    pode(nome, intervalo) {
      const t = this.ctx.currentTime;
      if (t - (this.ultimo[nome] === undefined ? -9 : this.ultimo[nome]) < intervalo) return false;
      this.ultimo[nome] = t; return true;
    }

    // ---------- peças básicas ----------
    tom(f, dur, o) {
      o = o || {};
      const c = this.ctx, t = o.t !== undefined ? o.t : c.currentTime;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.tipo || 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (o.ate) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.ate), t + (o.rampa || dur));
      const v = o.vol || 0.2, a = Math.min(o.ataque || 0.005, dur * 0.5);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      let saida = g;
      if (o.filtro) { const fl = c.createBiquadFilter(); fl.type = o.filtro; fl.frequency.value = o.ff || 1000; fl.Q.value = o.q || 0.7; g.connect(fl); saida = fl; }
      saida = this.panear(saida, o.pan);
      saida.connect(o.dest || this.sfx);
      if (o.eco) saida.connect(this.eco);
      osc.start(t); osc.stop(t + dur + 0.05);
      return osc;
    }

    chiado(dur, o) {
      o = o || {};
      const c = this.ctx, t = o.t !== undefined ? o.t : c.currentTime;
      const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      src.buffer = this.ruido; src.loop = true;
      fl.type = o.filtro || 'bandpass';
      fl.frequency.setValueAtTime(o.ff || 1000, t);
      fl.Q.value = o.q || 1;
      if (o.ffAte) fl.frequency.exponentialRampToValueAtTime(o.ffAte, t + dur);
      const v = o.vol || 0.2, a = Math.min(o.ataque || 0.005, dur * 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(g); this.panear(g, o.pan).connect(o.dest || this.sfx);
      src.start(t, this.acaso() * 1.5); src.stop(t + dur + 0.05);
    }

    // joga o som um pouco para a esquerda ou para a direita (fica menos cansativo no fone)
    panear(no, pan) {
      if (!pan || !this.ctx.createStereoPanner) return no;
      const p = this.ctx.createStereoPanner(); p.pan.value = pan; no.connect(p); return p;
    }

    arpejo(semis, base, passo, o) {
      const t0 = this.ctx.currentTime;
      semis.forEach((s, i) => this.tom(nota(base + s), o.dur || 0.18, Object.assign({}, o, { t: t0 + i * passo })));
    }

    // ---------- efeitos ----------
    tocar(nome, info) {
      if (!this.ctx || !this.ligado) return;
      const t = this.ctx.currentTime, r = () => 0.92 + this.acaso() * 0.16;
      switch (nome) {
        case 'arpao':
          if (!this.pode(nome, 0.08)) return;
          this.chiado(0.13, { ff: 900, ffAte: 3400, q: 1.6, vol: 0.13 });
          break;
        case 'tercado':
          if (!this.pode(nome, 0.08)) return;
          this.chiado(0.16, { ff: 2200, ffAte: 650, q: 0.9, vol: 0.11, ataque: 0.03 });
          this.tom(380, 0.12, { ate: 150, vol: 0.05, tipo: 'triangle' });
          break;
        case 'rede':
          if (!this.pode(nome, 0.15)) return;
          this.chiado(0.18, { ff: 600, ffAte: 1500, q: 0.7, vol: 0.09 });
          break;
        case 'boto':
          if (!this.pode(nome, 0.25)) return;
          this.tom(1500 * r(), 0.15, { ate: 2500, vol: 0.035 });
          this.tom(2400 * r(), 0.12, { t: t + 0.12, ate: 1700, vol: 0.025 });
          break;
        case 'lamparina':
          if (!this.pode(nome, 0.5)) return;
          this.chiado(0.35, { filtro: 'lowpass', ff: 900, vol: 0.06, ataque: 0.05 });
          break;
        case 'zarabatana':                      // sopro curto, sem estalo agudo
          if (!this.pode(nome, 0.12)) return;
          this.chiado(0.08, { ff: 1500, ffAte: 650, q: 1.1, vol: 0.06, ataque: 0.01, pan: (this.acaso() - 0.5) * 0.4 });
          break;
        case 'poraque':                         // zumbido elétrico
          if (!this.pode(nome, 0.2)) return;
          this.tom(92, 0.2, { tipo: 'square', vol: 0.045, filtro: 'lowpass', ff: 1800 });
          this.tom(95, 0.2, { tipo: 'square', vol: 0.04, filtro: 'lowpass', ff: 1800 });
          this.chiado(0.14, { ff: 2000, ffAte: 900, q: 3, vol: 0.05 });
          break;
        case 'jaci':                            // brilho do luar e um baque surdo
          if (!this.pode(nome, 0.3)) return;
          this.tom(nota(24), 0.5, { vol: 0.035, ataque: 0.02 });
          this.tom(nota(31), 0.45, { t: t + 0.04, vol: 0.025, ataque: 0.02 });
          this.tom(95, 0.25, { ate: 42, vol: 0.13 });
          break;
        case 'curupira':                        // ventania de folhas
          if (!this.pode(nome, 0.3)) return;
          this.chiado(0.38, { ff: 380, ffAte: 1300, q: 0.7, vol: 0.12, ataque: 0.06 });
          this.tom(72, 0.3, { ate: 44, vol: 0.12 });
          break;
        case 'veneno':                          // cobra cuspindo: "ptui" molhado
          if (!this.pode(nome, 0.25)) return;
          this.chiado(0.12, { ff: 1100, ffAte: 450, q: 2, vol: 0.07 });
          this.tom(220, 0.1, { ate: 120, vol: 0.05, tipo: 'triangle' });
          break;
        case 'poca':                            // veneno caindo no chão
          if (!this.pode(nome, 0.2)) return;
          this.chiado(0.22, { filtro: 'lowpass', ff: 700, vol: 0.08, ataque: 0.01 });
          break;
        case 'fogo_cai':                        // chuva de fogo do Boitatá
          if (!this.pode(nome, 0.12)) return;
          this.tom(85, 0.22, { ate: 40, vol: 0.12 });
          this.chiado(0.25, { ff: 900, ffAte: 400, q: 0.8, vol: 0.07 });
          break;
        case 'pisca':                           // visagem sumindo/aparecendo
          if (!this.pode(nome, 0.3)) return;
          this.chiado(0.3, { ff: 500, ffAte: 1600, q: 2.5, vol: 0.035, ataque: 0.05 });
          break;
        case 'moeda':                           // moedinha: dois toques médios, sem agudo
          if (!this.pode(nome, 0.07)) return;
          this.tom(nota(12), 0.08, { vol: 0.05, tipo: 'triangle' });
          this.tom(nota(16), 0.12, { t: t + 0.06, vol: 0.045, tipo: 'triangle' });
          break;
        case 'acerto':
          if (!this.pode(nome, 0.035)) return;
          this.tom(175 * r(), 0.07, { ate: 85, vol: 0.09 });
          break;
        case 'abate':
          if (!this.pode(nome, 0.06)) return;
          this.tom(520 * r(), 0.09, { tipo: 'square', ate: 160, vol: 0.032, filtro: 'lowpass', ff: 1400, pan: (this.acaso() - 0.5) * 0.5 });
          this.chiado(0.06, { ff: 1100, q: 0.8, vol: 0.025 });
          break;
        case 'abate_visagem':
          if (!this.pode(nome, 0.06)) return;
          this.tom(640 * r(), 0.28, { ate: 230, vol: 0.045 });
          this.chiado(0.22, { ff: 1900, ffAte: 600, q: 2, vol: 0.03 });
          break;
        case 'alma': {
          if (!this.pode(nome, 0.028)) return;
          if (t - this.comboT > 0.7) this.combo = 0;
          this.comboT = t;
          const st = Math.min(this.combo++, 10);
          const f = nota(12 + PENTA[st % 5] + 12 * Math.floor(st / 5));
          this.tom(f, 0.09, { vol: 0.045, tipo: 'triangle' });
          this.tom(f * 2, 0.06, { vol: 0.015 });
          break;
        }
        case 'nivel':
          this.arpejo([0, 3, 7, 10, 12, 15, 19], 12, 0.06, { tipo: 'triangle', vol: 0.1, dur: 0.22 });
          this.tom(nota(36), 0.5, { t: t + 0.42, vol: 0.04 });
          break;
        case 'dano':
          if (!this.pode(nome, 0.15)) return;
          this.tom(150, 0.22, { ate: 48, vol: 0.32 });
          this.chiado(0.12, { filtro: 'lowpass', ff: 700, vol: 0.16 });
          break;
        case 'investida':
          if (!this.pode(nome, 0.3)) return;
          this.tom(125 * r(), 0.16, { tipo: 'sawtooth', ate: 70, vol: 0.06, filtro: 'lowpass', ff: 650 });
          break;
        case 'assobio': {                       // o assobio da Matinta: fiiiiu...
          const c = this.ctx, osc = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
          osc.frequency.setValueAtTime(1250, t);
          osc.frequency.exponentialRampToValueAtTime(2350, t + 0.35);
          osc.frequency.exponentialRampToValueAtTime(1500, t + 1.05);
          lfo.frequency.value = 6.5; lg.gain.value = 35; lfo.connect(lg); lg.connect(osc.frequency);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.08);
          g.gain.setValueAtTime(0.08, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          osc.connect(g); g.connect(this.sfx); g.connect(this.eco);
          osc.start(t); lfo.start(t); osc.stop(t + 1.15); lfo.stop(t + 1.15);
          break;
        }
        case 'sumico':
          this.chiado(0.4, { ff: 300, ffAte: 3200, q: 3, vol: 0.07 });
          break;
        case 'item':
          this.tom(1046, 0.45, { vol: 0.08 });
          this.tom(1568, 0.5, { t: t + 0.06, vol: 0.06 });
          this.tom(2093, 0.6, { t: t + 0.12, vol: 0.045 });
          break;
        case 'bau':
          this.arpejo([0, 4, 7, 12, 16, 19, 24], 3, 0.07, { tipo: 'triangle', vol: 0.1, dur: 0.3 });
          break;
        case 'aviso':                           // o rio roncando antes da pororoca
          this.chiado(3.4, { filtro: 'lowpass', ff: 150, vol: 0.38, ataque: 1.4 });
          this.tom(42, 3.4, { vol: 0.28, ataque: 1.2 });
          break;
        case 'pororoca':                        // a maré entrando
          this.chiado(15, { ff: 520, q: 0.4, vol: 0.12, ataque: 2.5 });
          this.chiado(15, { filtro: 'lowpass', ff: 220, vol: 0.2, ataque: 2 });
          break;
        case 'boitata':                         // rugido do Boitatá
          this.tom(72, 1.7, { tipo: 'sawtooth', ate: 44, vol: 0.22, filtro: 'lowpass', ff: 480, ataque: 0.12 });
          this.chiado(1.7, { ff: 380, ffAte: 2600, q: 0.6, vol: 0.18, ataque: 0.2 });
          break;
        case 'matinta':                         // chegada da Matinta
          this.tom(nota(-12), 1.6, { tipo: 'triangle', vol: 0.12, ataque: 0.3 });
          this.tom(nota(-11), 1.6, { tipo: 'triangle', vol: 0.1, ataque: 0.3 });
          break;
        case 'cuspe':
          this.chiado(0.45, { ff: 300, ffAte: 1900, q: 0.8, vol: 0.16 });
          break;
        case 'saia':                            // giro da saia: farfalhar que sobe e um chocalho
          if (!this.pode(nome, 0.25)) return;
          this.chiado(0.3, { ff: 700, ffAte: 2400, q: 1.2, vol: 0.08, ataque: 0.04 });
          this.chiado(0.05, { ff: 5200, q: 4, vol: 0.025, t: t + 0.05 });
          this.chiado(0.05, { ff: 5200, q: 4, vol: 0.025, t: t + 0.14 });
          break;
        case 'arremesso':                       // macaco jogando castanha
          if (!this.pode(nome, 0.18)) return;
          this.chiado(0.09, { ff: 1300, ffAte: 600, q: 1.4, vol: 0.04, pan: (this.acaso() - 0.5) * 0.6 });
          break;
        case 'pancada':                         // castanha ou tronco acertando
          if (!this.pode(nome, 0.1)) return;
          this.tom(160, 0.09, { ate: 80, vol: 0.08, tipo: 'triangle' });
          break;
        case 'estouro':                         // manada de queixadas correndo
          if (!this.pode(nome, 2)) return;
          this.chiado(4.5, { filtro: 'lowpass', ff: 260, vol: 0.3, ataque: 0.5 });
          for (let i = 0; i < 14; i++) this.tom(60 + this.acaso() * 20, 0.12, { t: t + i * 0.3, ate: 40, vol: 0.09 });
          break;
        case 'pisao':                           // pisão do Mapinguari
          if (!this.pode(nome, 0.3)) return;
          this.tom(70, 0.45, { ate: 30, vol: 0.3 });
          this.chiado(0.5, { filtro: 'lowpass', ff: 400, vol: 0.2, ataque: 0.01 });
          break;
        case 'rugido':                          // rugido do Mapinguari
          if (!this.pode(nome, 1)) return;
          this.tom(58, 1.3, { tipo: 'sawtooth', ate: 38, vol: 0.22, filtro: 'lowpass', ff: 380, ataque: 0.1 });
          this.chiado(1.2, { ff: 260, ffAte: 900, q: 0.7, vol: 0.14, ataque: 0.15 });
          break;
        case 'tronco':                          // tronco voando
          if (!this.pode(nome, 0.3)) return;
          this.chiado(0.4, { ff: 300, ffAte: 900, q: 0.8, vol: 0.12, ataque: 0.05 });
          break;
        case 'mapinguari':                      // chegada do Mapinguari
          this.tom(48, 2, { tipo: 'sawtooth', ate: 34, vol: 0.24, filtro: 'lowpass', ff: 300, ataque: 0.2 });
          this.chiado(1.8, { filtro: 'lowpass', ff: 300, vol: 0.2, ataque: 0.3 });
          break;
        case 'neblina':                         // a neblina chegando: um sopro longo e baixo
          this.chiado(5, { ff: 700, q: 0.3, vol: 0.06, ataque: 2 });
          break;
        case 'vitoria':
          this.arpejo([0, 4, 7, 12, 7, 12, 16, 19, 24], 3, 0.11, { tipo: 'triangle', vol: 0.12, dur: 0.35 });
          break;
        case 'derrota':
          this.arpejo([7, 3, 0, -5, -9], 0, 0.28, { tipo: 'sine', vol: 0.12, dur: 0.6 });
          break;
      }
    }

    // ---------- música ----------
    iniciarMusica() {
      if (!this.ctx || this.musicaOn) return;
      this.musicaOn = true;
      this.passo = 0; this.proxPasso = this.ctx.currentTime + 0.1;
      this.vento();
      if (root.setInterval) this.timer = root.setInterval(() => this.agendar(this.ctx.currentTime + 0.25), 60);
    }

    pararMusica() {
      this.musicaOn = false;
      if (this.timer) { root.clearInterval(this.timer); this.timer = null; }
      if (this.ventoSrc) { try { this.ventoSrc.stop(); } catch (e) {} this.ventoSrc = null; }
    }

    vento() {                                 // fundo de mata: vento baixinho e contínuo
      const c = this.ctx, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      src.buffer = this.ruido; src.loop = true;
      fl.type = 'lowpass'; fl.frequency.value = 380;
      g.gain.value = 0.05;
      src.connect(fl); fl.connect(g); g.connect(this.mus);
      src.start(); this.ventoSrc = src;
    }

    agendar(ate) {
      while (this.proxPasso < ate) {
        this.tocarPasso(this.passo, this.proxPasso);
        this.proxPasso += 60 / ESTILOS[this.estilo].bpm / 4;
        this.passo = (this.passo + 1) % 64;
      }
    }

    tocarPasso(p, t) {
      const E = ESTILOS[this.estilo] || ESTILOS[1];
      const s = p % 16, raiz = E.raizes[Math.floor(p / 16) % 4], forte = this.intensidade > 0.5;
      const M = { dest: this.mus, t };
      // curimbó (tambor grave)
      if (E.curimbo[s] || (forte && (s === 8 || s === 14))) {
        this.tom(s === 0 ? 100 : 88, 0.28, Object.assign({}, M, { ate: 52, vol: s === 0 ? 0.42 : 0.3 }));
      }
      // tapa no couro
      if (E.tapa[s]) this.chiado(0.06, Object.assign({}, M, { ff: 1700, q: 2.2, vol: 0.14 }));
      // ganzá (chocalho) macio: um "chh" no contratempo, levemente à direita; nas lutas de chefe ganha mais batidas
      if (s % 4 === 2 || (forte && s % 4 === 0)) {
        const v = (s % 4 === 2 ? 0.026 : 0.012) * (0.75 + this.acaso() * 0.5) * (E.zumbido ? 0.6 : 1);
        this.chiado(0.1, Object.assign({}, M, { t: t + this.acaso() * 0.008, ff: 3000 + this.acaso() * 600, q: 0.8, vol: v, ataque: 0.025, pan: 0.3 }));
      }
      // baixo
      if (E.baixo[s]) this.tom(nota(raiz - 12), E.zumbido ? 0.9 : 0.32, Object.assign({}, M, { tipo: 'triangle', vol: 0.2, filtro: 'lowpass', ff: 520 }));
      // luta de chefe: baixo pulsando em colcheias, que dá urgência
      if (forte && s % 2 === 0) this.tom(nota(raiz - 24), 0.14, Object.assign({}, M, { tipo: 'sawtooth', vol: 0.06, filtro: 'lowpass', ff: 300 }));
      // Mata Fechada: um zumbido grave e longo no começo de cada compasso
      if (E.zumbido && s === 0) this.tom(nota(raiz - 24), 2.6, Object.assign({}, M, { tipo: 'sawtooth', vol: 0.035, filtro: 'lowpass', ff: 220, ataque: 0.8 }));
      // melodia dedilhada (na mata, uma flauta), com eco
      if (s % 2 === 0 && this.acaso() < (forte ? E.dens + 0.18 : E.dens)) {
        const grau = E.escala[Math.floor(this.acaso() * 5)] + (this.acaso() < 0.3 ? 12 : 0);
        this.tom(nota(raiz + 12 + grau), E.zumbido ? 0.5 : 0.26, Object.assign({}, M, { tipo: E.mel, vol: E.zumbido ? 0.06 : 0.07, filtro: 'lowpass', ff: 2600, eco: true, ataque: E.zumbido ? 0.06 : undefined }));
      }
      // grilos e sapos
      if (this.acaso() < 0.07) { const lado = (this.acaso() - 0.5) * 1.4; for (let k = 0; k < 3; k++) this.tom(3900 + this.acaso() * 250, 0.03, Object.assign({}, M, { t: t + k * 0.05, vol: 0.007, pan: lado })); }
      if (s === 9 && this.acaso() < 0.2) this.tom(185, 0.2, Object.assign({}, M, { tipo: 'square', ate: 140, vol: 0.022, filtro: 'lowpass', ff: 520 }));
      // Mata Fechada: de vez em quando um pio de coruja ao longe
      if (E.zumbido && s === 4 && this.acaso() < 0.08) { this.tom(520, 0.35, Object.assign({}, M, { tipo: 'sine', ate: 470, vol: 0.03, eco: true })); this.tom(500, 0.5, Object.assign({}, M, { t: t + 0.45, tipo: 'sine', ate: 430, vol: 0.03, eco: true })); }
    }
  }

  const som = new Som();
  if (typeof module !== 'undefined' && module.exports) module.exports = { Som };
  root.LMSom = som;
})(typeof window !== 'undefined' ? window : globalThis);
