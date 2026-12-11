// mede quanto tempo cada arma leva para derrubar o Mapinguari
// uso: node tools/medir-chefe.js [logic.js]
const LM = require(process.argv[2] || require('path').join(__dirname, '../src/logic.js'));
const ks = Object.keys(LM.WEAPONS).filter(k => !LM.WEAPONS[k].so);
for (const lvl of [6, 7]) {
  const linha = [];
  for (const k of ks) {
    const S = LM.createGame(5, {}, { fase: 2 });
    S.weapons = { [k]: { lvl, cd: 0.2 } };
    Object.assign(S.player, { maxHp: 1e9, hp: 1e9, level: 25, extra: 2, mArea: 1.4, mCd: 0.75, mDano: 1.3 });
    S.t = 329.5; S.flags = { estouroAviso: 1, estouro1: 1, estouro2: 1, matinta: 1, neblina: 1 };
    let t0 = null, fim = null;
    for (let f = 0; f < 60 * 240 && !fim; f++) {
      LM.update(S, { dx: Math.sin(f / 90), dy: Math.cos(f / 130) }, 1 / 60);
      if (S.state === 'levelup') { S.state = 'play'; S.pending = 0; }
      if (S.mapinguari && t0 === null) t0 = S.t;
      if (t0 !== null && !S.mapinguari) fim = S.t - t0;
    }
    linha.push(`${k} ${fim ? Math.round(fim) + 's' : 'vivo'}`);
  }
  console.log('Mapinguari, nível', lvl + ':', linha.join('  '));
}
