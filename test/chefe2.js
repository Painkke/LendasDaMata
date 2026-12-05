// Quanto tempo o Mapinguari dura contra a mesma montagem do test/chefe.js (nível 26, Boto Encantado)?
// Uso: node test/chefe2.js [nível] [heroi]
const LM = require('../src/logic.js');
const N = 5, nivel = +process.argv[2] || 26, heroi = process.argv[3] || 'pescadora';
let soma = 0, danoT = 0;
for (let s = 1; s <= N; s++) {
  const S = LM.createGame(s * 313, {}, { fase: 2, heroi });
  S.weapons = { arpao: { lvl: 2, cd: 0 }, jaci: { lvl: 4, cd: 0 }, boto: { lvl: 7, cd: 0 }, poraque: { lvl: 2, cd: 0 }, curupira: { lvl: 2, cd: 0 }, zarabatana: { lvl: 1, cd: 0 } };
  if (heroi === 'dancarina') { delete S.weapons.arpao; S.weapons.saia = { lvl: 4, cd: 0 }; }
  for (const [k, n] of [['ima', 1], ['forca', 2], ['ritmo', 2], ['cuia', 1], ['vida', 2]]) for (let i = 0; i < n; i++) { S.state = 'levelup'; S.offer = [{ kind: 'passive', key: k }]; S.pending = 1; LM.choose(S, 0); }
  S.player.level = nivel; S.player.next = 1e9; S.player.hp = S.player.maxHp = 1e6;
  S.flags = { estouroAviso: true, estouro1: true, estouro2: true, neblina: true, matinta: true }; S.t = LM.CFG.MAPINGUARI_T - 0.1;
  let t0 = null, hp0 = 1e6;
  while (S.state !== 'win' && S.t < 650) {
    const b = S.mapinguari;
    const dx = b ? Math.cos(S.t) : 0, dy = b ? Math.sin(S.t) : 0;      // anda em círculo, como um jogador
    LM.update(S, { dx, dy }, 1 / 60);
    if (S.mapinguari && t0 === null) t0 = S.t;
    if (S.state === 'levelup') { S.pending = 0; S.state = 'play'; S.offer = null; }
  }
  soma += S.t - (t0 || S.t); danoT += hp0 - S.player.hp;
}
console.log('nível', nivel, heroi, '→ Mapinguari dura em média', (soma / N).toFixed(0), 's; dano levado (andando em círculo):', (danoT / N).toFixed(0));
