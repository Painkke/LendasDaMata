// mede cada arma sozinha (abates e dano por segundo) em 60 s de partida
// uso: node tools/medir-armas.js [logic.js] [armas separadas por vírgula]  (NIV=1,4,6,7  T0=280  BENCAOS=1)
const LM = require(process.argv[2] || require('path').join(__dirname, '../src/logic.js'));
const so = process.argv[3];
const ks = Object.keys(LM.WEAPONS).filter(k => !LM.WEAPONS[k].so && (!so || so.split(',').includes(k)));
for (const lvl of (process.env.NIV || '1,4,6,7').split(',').map(Number)) {
  const linha = [];
  for (const k of ks) {
    let kills = 0, dano = 0;
    for (const seed of [1, 2, 3]) {
      const S = LM.createGame(seed * 77);
      S.weapons = { [k]: { lvl, cd: 0.2 } };
      S.player.maxHp = S.player.hp = 1e9; S.player.level = 18; S.t = +(process.env.T0 || 150);
      if (process.env.BENCAOS) Object.assign(S.player, { extra: 2, mArea: 1.4, mCd: 0.75, mDano: 1.3 });
      let d = 0; const hp0 = new Map();
      for (let f = 0; f < 60 * 60; f++) {
        LM.update(S, { dx: Math.sin(f / 90), dy: Math.cos(f / 130) }, 1 / 60);
        if (S.state === 'levelup') { S.state = 'play'; S.pending = 0; }
        for (const ev of S.events) if (ev.type === 'hit') d += ev.dmg;
      }
      kills += S.kills; dano += d;
    }
    linha.push(`${k} ${Math.round(kills / 3)}/${Math.round(dano / 3 / 60)}`);
  }
  console.log('nível', lvl, '(abates/dano por s):', linha.join('  '));
}
