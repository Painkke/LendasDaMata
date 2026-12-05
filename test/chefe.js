// Quanto tempo o Boitatá dura contra a montagem do último print (nível 26, Boto Encantado)?
const LM = require('../src/logic.js');
const N = 5; let soma = 0;
for (let s = 1; s <= N; s++) {
  const S = LM.createGame(s * 313);
  S.weapons = { arpao: { lvl: 2, cd: 0 }, jaci: { lvl: 4, cd: 0 }, boto: { lvl: 7, cd: 0 }, poraque: { lvl: 2, cd: 0 }, curupira: { lvl: 2, cd: 0 }, zarabatana: { lvl: 1, cd: 0 } };
  // bênçãos prováveis (8 escolhas): ímã 1, força 2, ritmo 2, cuia 1, vida 2
  for (const [k, n] of [['ima', 1], ['forca', 2], ['ritmo', 2], ['cuia', 1], ['vida', 2]]) for (let i = 0; i < n; i++) { S.state = 'levelup'; S.offer = [{ kind: 'passive', key: k }]; S.pending = 1; LM.choose(S, 0); }
  S.player.level = +process.argv[2] || 26; S.player.next = 1e9; S.player.hp = S.player.maxHp = 1e6;
  S.flags = { matinta: true, warn: true }; S.t = LM.CFG.BOITATA_T - 0.1;
  let t0 = null;
  while (S.state !== 'win' && S.t < 600) {
    const b = S.boitata; const p = S.player;
    // anda em círculo perto do chefe, como um jogador
    const dx = b ? Math.cos(S.t) : 0, dy = b ? Math.sin(S.t) : 0;
    LM.update(S, { dx, dy }, 1 / 60);
    if (S.boitata && t0 === null) t0 = S.t;
    if (S.state === 'levelup') { S.pending = 0; S.state = 'play'; S.offer = null; }
  }
  soma += S.t - t0;
}
console.log('nível', process.argv[2] || 26, '→ Boitatá dura em média', (soma / N).toFixed(0), 's');
