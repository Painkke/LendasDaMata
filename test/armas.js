// Testa todas as armas (níveis 1 a 7) e as bênçãos novas: nada pode quebrar, e mede quanto o Boitatá dura
const LM = require('../src/logic.js');
const parado = () => ({ dx: 0, dy: 0 });
let erros = 0;
const grupos = [['zarabatana', 'poraque', 'jaci', 'curupira', 'arpao', 'boto'], ['rede', 'tercado', 'reza', 'lamparina', 'zarabatana', 'jaci']];
for (const nivel of [1, 4, 6, 7]) {
  for (const g of grupos) {
    const S = LM.createGame(4242 + nivel);
    S.weapons = {}; g.forEach(k => { S.weapons[k] = { lvl: nivel, cd: 0.2 }; });
    for (const [k, P] of Object.entries(LM.PASSIVES)) { S.passives[k] = 0; }
    if (nivel === 7) {   // com todas as bênçãos no máximo
      for (const [k, P] of Object.entries(LM.PASSIVES)) for (let i = 0; i < P.max; i++) { S.pending = 1; S.state = 'levelup'; S.offer = [{ kind: 'passive', key: k, lvl: i + 1 }]; LM.choose(S, 0); }
    }
    S.player.maxHp = S.player.hp = 1e9; S.player.level = 25; S.t = 320;
    let tb = null, tf = null;
    for (let f = 0; f < 60 * 120; f++) {
      LM.update(S, parado(), 1 / 60);
      if (S.state === 'levelup') LM.choose(S, 0);
      if (S.boitata && tb === null) tb = S.t;
      if (tb !== null && !S.boitata && tf === null && S.flags.boitata) tf = S.t;
      for (const e of S.enemies) if (!Number.isFinite(e.x) || !Number.isFinite(e.hp)) { erros++; console.log('NaN', e.kind); break; }
      if (S.state === 'win') break;
    }
    console.log(`nível ${nivel} [${g.join(',')}]: estado ${S.state}, abates ${S.kills}, Boitatá ${tf ? (tf - tb).toFixed(1) + 's' : 'vivo'}`);
  }
}
// oferta: evolução aparece com a arma no 6 + bênção certa
const S = LM.createGame(1); S.weapons = { rede: { lvl: 6, cd: 1 } }; S.passives = { cuia: 1 };
S.pending = 1; LM.update(S, parado(), 1 / 60);
const ev = S.offer.find(o => o.kind === 'evo');
console.log('oferta com evolução:', S.offer.map(o => o.title + ' ' + o.tag).join(' | '));
if (!ev) { erros++; console.log('ERRO: evolução não apareceu'); }
LM.choose(S, S.offer.indexOf(ev));
if (S.weapons.rede.lvl !== 7 || LM.nomeArma('rede', S.weapons.rede) !== 'Rede de Arrasto') { erros++; console.log('ERRO: evolução não aplicou'); }
// limite de 6 armas
const T = LM.createGame(2); ['arpao', 'rede', 'tercado', 'reza', 'lamparina', 'boto'].forEach(k => { T.weapons[k] = { lvl: 1, cd: 1 }; });
T.pending = 1; LM.update(T, parado(), 1 / 60);
if (T.offer.some(o => o.tag === 'NOVA')) { erros++; console.log('ERRO: ofereceu a 7ª arma'); }
console.log(erros ? 'FALHOU' : 'OK: todas as armas funcionam');
