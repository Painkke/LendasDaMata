// Lendas da Mata — artes do SpriteCook (pasta assets/).
// LM_SHEETS: folhas de animação. fw/fh = tamanho do quadro; frames = quantos; fps = velocidade;
//            scale = ajuste para o tamanho no jogo; loop = repete ou toca uma vez; faceLeft = desenho olha para a esquerda.
// LM_PICS: imagens paradas (itens, ícones, texturas e enfeites). scale = ajuste de tamanho.
(function (root) {
  root.LM_SHEETS = {
    pescadora_parada:  { src: 'assets/pescadora_parada.png',  fw: 88,  fh: 88,  frames: 8,  fps: 7,  scale: 0.74, loop: true },
    pescadora_andando: { src: 'assets/pescadora_andando.png', fw: 88,  fh: 88,  frames: 8,  fps: 11, scale: 0.756, loop: true },
    pescadora_ataque:  { src: 'assets/pescadora_ataque.png',  fw: 92,  fh: 92,  frames: 8,  fps: 18, scale: 0.785, loop: false },
    pescadora_dano:    { src: 'assets/pescadora_dano.png',    fw: 92,  fh: 92,  frames: 6,  fps: 16, scale: 0.785, loop: false },
    pescadora_morte:   { src: 'assets/pescadora_morte.png',   fw: 92,  fh: 92,  frames: 10, fps: 9,  scale: 0.785, loop: false },
    visagem:           { src: 'assets/visagem.png',           fw: 174, fh: 174, frames: 8,  fps: 8,  scale: 0.36, loop: true, faceLeft: true },
    porco:             { src: 'assets/porco.png',             fw: 72,  fh: 72,  frames: 8,  fps: 12, scale: 0.77, loop: true, faceLeft: true },
    matinta:           { src: 'assets/matinta.png',           fw: 178, fh: 178, frames: 8,  fps: 7,  scale: 0.58, loop: true, faceLeft: true },
    morcego:           { src: 'assets/morcego.png',           fw: 90,  fh: 90,  frames: 8,  fps: 14, scale: 0.56, loop: true },
    cobra:             { src: 'assets/cobra.png',             fw: 86,  fh: 86,  frames: 8,  fps: 9,  scale: 0.56,  loop: true, faceLeft: true },
    boitata:           { src: 'assets/boitata.png',           fw: 174, fh: 174, frames: 8,  fps: 11, scale: 0.56, loop: true },
    seg:               { src: 'assets/seg.png',               fw: 164, fh: 164, frames: 8,  fps: 11, scale: 0.34, loop: true },
    // Dançarina de carimbó (herói 2)
    dancarina_parada:  { src: 'assets/dancarina_parada.png',  fw: 182, fh: 182, frames: 8,  fps: 8,  scale: 0.39, loop: true },
    dancarina_andando: { src: 'assets/dancarina_andando.png', fw: 182, fh: 182, frames: 8,  fps: 11, scale: 0.39, loop: true },
    dancarina_ataque:  { src: 'assets/dancarina_ataque.png',  fw: 182, fh: 182, frames: 8,  fps: 20, scale: 0.39, loop: false },
    dancarina_morte:   { src: 'assets/dancarina_morte.png',   fw: 182, fh: 182, frames: 10, fps: 9,  scale: 0.39, loop: false },
    // Mata Fechada (Fase 2)
    macaco:            { src: 'assets/macaco.png',            fw: 158, fh: 158, frames: 8,  fps: 12, scale: 0.3,  loop: true, faceLeft: true },
    onca:              { src: 'assets/onca.png',              fw: 90,  fh: 90,  frames: 8,  fps: 12, scale: 0.8,  loop: true, faceLeft: true },
    mapinguari:        { src: 'assets/mapinguari.png',        fw: 174, fh: 174, frames: 8,  fps: 7,  scale: 0.85, loop: true, faceLeft: true },
    // efeitos animados (o jogo reaproveita os sprites e limita quantos aparecem ao mesmo tempo)
    fx_abate:          { src: 'assets/fx_abate.png',          fw: 56,  fh: 56,  frames: 8,  fps: 16, scale: 1, loop: false },
    fx_explosao:       { src: 'assets/fx_explosao.png',       fw: 72,  fh: 72,  frames: 8,  fps: 16, scale: 1, loop: false },
    fx_poca:           { src: 'assets/fx_poca.png',           fw: 108, fh: 108, frames: 8,  fps: 8,  scale: 1, loop: true, cw: 95 },
  };

  root.LM_PICS = {
    arpao:      { src: 'assets/arpao.png',      scale: 1 },
    boto:       { src: 'assets/boto.png',       scale: 1.1 },
    luz:        { src: 'assets/luz.png',        scale: 1 },
    fogo:       { src: 'assets/fogo.png',       scale: 1 },
    alma:       { src: 'assets/alma.png',       scale: 0.8 },
    tacaca:     { src: 'assets/tacaca.png',     scale: 1 },
    muiraquita: { src: 'assets/muiraquita.png', scale: 1 },
    bau:        { src: 'assets/bau.png',        scale: 1.1 },
    bola:       { src: 'assets/bola.png',       scale: 1 },
    ic_rede:    { src: 'assets/ic_rede.png',    scale: 1 },
    ic_tercado: { src: 'assets/ic_tercado.png', scale: 1 },
    ic_coracao: { src: 'assets/ic_coracao.png', scale: 1 },
    ic_pes:     { src: 'assets/ic_pes.png',     scale: 1 },
    ic_ima:     { src: 'assets/ic_ima.png',     scale: 1 },
    fx_golpe:   { src: 'assets/fx_golpe.png',   scale: 1 },
    fx_rede:    { src: 'assets/fx_rede.png',    scale: 1 },
    fx_fumaca:  { src: 'assets/fx_fumaca.png',  scale: 1 },
    fx_faisca:  { src: 'assets/fx_faisca.png',  scale: 1 },
    ui_painel:  { src: 'assets/ui_painel.png',  scale: 1 },
    tex_chao:   { src: 'assets/tex_chao.png',   scale: 2 },
    tex_agua:   { src: 'assets/tex_agua.png',   scale: 2 },
    tex_mata:   { src: 'assets/tex_mata.png',   scale: 2 },
    castanha:   { src: 'assets/castanha.png',   scale: 0.75 },
    saia_roda:  { src: 'assets/saia_roda.png',  scale: 1 },
    mapa:       { src: 'assets/mapa.png',       scale: 1 },
    benzedeira: { src: 'assets/benzedeira.png', scale: 1 },
    ferreiro:   { src: 'assets/ferreiro.png',   scale: 1 },
    costureira: { src: 'assets/costureira.png', scale: 1 },
    erveira:    { src: 'assets/erveira.png',    scale: 1 },
    tronco:     { src: 'assets/tronco.png',     scale: 1.2 },
    // armas e bênçãos novas
    dardo:          { src: 'assets/dardo.png',          scale: 0.75 },
    ic_zarabatana:  { src: 'assets/ic_zarabatana.png',  scale: 1 },
    ic_poraque:     { src: 'assets/ic_poraque.png',     scale: 1 },
    ic_jaci:        { src: 'assets/ic_jaci.png',        scale: 1 },
    ic_curupira:    { src: 'assets/ic_curupira.png',    scale: 1 },
    ic_forca:       { src: 'assets/ic_forca.png',       scale: 1 },
    ic_ritmo:       { src: 'assets/ic_ritmo.png',       scale: 1 },
    ic_saia:        { src: 'assets/ic_saia.png',        scale: 1 },
    ic_cuia:        { src: 'assets/ic_cuia.png',        scale: 1 },
    ic_escama:      { src: 'assets/ic_escama.png',      scale: 1 },
    // raio do poraquê: imagem parada que o jogo estica em cada trecho e faz tremer (cw/ch = tamanho da arte)
    fx_raio:        { src: 'assets/fx_raio.png',        scale: 1, cw: 128, ch: 32 },
  };

  // enfeites recortados das folhas do SpriteCook (veja tools/recortar-enfeites.js)
  // tipo: 'chao' fica no chão (por baixo de tudo), 'alto' tem altura (ordem pela posição), 'rio' fica na água
  root.LM_DECOR = root.LM_DECOR || [];

  // moldura de madeira dos cartões: bordas da imagem (esq, dir, cima, baixo) e escala de desenho
  root.LM_UI_PAINEL = { esq: 64, dir: 64, cima: 50, baixo: 50, escala: 0.5 };
})(typeof window !== 'undefined' ? window : globalThis);
