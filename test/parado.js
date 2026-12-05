// Quanto tempo a montagem do Rafael (print das 5:22) aguenta PARADA a partir de 4:20?
const LM = require('../src/logic.js');
let soma = 0; const N = 6;
for (let s = 1; s <= N; s++) {
  const S = LM.createGame(s * 911);
  S.weapons = { arpao: { lvl: 3, cd: 0 }, boto: { lvl: 5, cd: 0 }, reza: { lvl: 3, cd: 0 }, tercado: { lvl: 5, cd: 0 }, rede: { lvl: 3, cd: 0 } };
  S.player.level = 18; S.player.next = 999999;
  // aquece de 4:00 a 4:20 com ela se mexendo, depois para
  S.t = 240; S.flags.matinta = true; S.flags.warn = true;
  while (S.t < 260 && S.state !== 'dead') { LM.update(S, { dx: Math.sin(S.t), dy: Math.cos(S.t * 0.7) }, 1 / 60); if (S.state === 'levelup') { S.pending = 0; S.state = 'play'; } }
  S.player.hp = S.player.maxHp; S.player.x = 1200; // longe da água
  const t0 = S.t;
  while (S.state !== 'dead' && S.t < t0 + 180) { LM.update(S, { dx: 0, dy: 0 }, 1 / 60); if (S.state === 'levelup') { S.pending = 0; S.state = 'play'; } }
  soma += S.t - t0;
}
console.log('aguenta parada em média', (soma / N).toFixed(0), 's');
