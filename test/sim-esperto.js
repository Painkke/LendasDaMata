// simulação com um robô mais esperto (desvia de poças, chuva de fogo e investidas) e escolhas boas
const path = process.argv[2] || '../src/logic.js', N = +process.argv[3] || 10, VERB = process.argv[4] === 'v';
const LM = require(path);
if (process.env.CFG) Object.assign(LM.CFG, JSON.parse(process.env.CFG));
function bot(S) {
  const p = S.player; let fx = 0, fy = 0;
  for (const e of S.enemies) {
    const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy;
    const k = e.elite ? 3 : e.kind === 'boitata' ? 4 : 1;
    if (d2 < 220 * 220) { const w = k / (d2 + 400); fx += dx * w; fy += dy * w; }
    if (e.prep > 0 && d2 < 300 * 300) {          // sai da linha da investida
      const l = Math.hypot(e.cvx, e.cvy) || 1, ux = e.cvx / l, uy = e.cvy / l, side = (-dx * uy + dy * ux) >= 0 ? 1 : -1;
      fx += -uy * side * 0.02; fy += ux * side * 0.02;
    }
  }
  for (const f of S.eprojs) { const dx = p.x - (f.tx ?? f.x), dy = p.y - (f.ty ?? f.y), d2 = dx * dx + dy * dy; if (d2 < 120 * 120) { const w = 3 / (d2 + 100); fx += dx * w; fy += dy * w; } }
  for (const q of (S.pocas || [])) { const dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy; if (d2 < (q.r + 40) ** 2) { const w = 6 / (d2 + 100); fx += dx * w; fy += dy * w; } }
  for (const c of (S.chuvas || [])) { const dx = p.x - c.x, dy = p.y - c.y, d2 = dx * dx + dy * dy; if (d2 < (c.r + 30) ** 2) { const w = 8 / (d2 + 50); fx += dx * w; fy += dy * w; } }
  fx += (S.floodX + 260 - p.x) > 0 ? 0.004 : 0;
  fx += (LM.CFG.W / 2 - p.x) * 0.000004; fy += (LM.CFG.H / 2 - p.y) * 0.000004;
  let g = null, gd = 1e12;
  for (const gm of S.gems) { const d = (gm.x - p.x) ** 2 + (gm.y - p.y) ** 2; if (d < gd) { gd = d; g = gm; } }
  const danger = Math.hypot(fx, fy);
  if (g && gd < 400 * 400) { const d = Math.sqrt(gd) || 1; const w = danger < 0.004 ? 0.01 : 0.002; fx += (g.x - p.x) / d * w; fy += (g.y - p.y) / d * w; }
  fx += -fy * 0.6; fy += fx * 0.6;
  const l = Math.hypot(fx, fy);
  return l > 1e-6 ? { dx: fx / l, dy: fy / l } : { dx: 0, dy: 0 };
}
function nota(o, S) {
  if (o.kind === 'evo') return 100;
  if (o.kind === 'weapon' && o.tag !== 'NOVA') return 60 + o.lvl;
  if (o.kind === 'passive' && ['forca', 'ritmo', 'cuia', 'vida', 'sorte'].includes(o.key)) return 50;
  if (o.kind === 'weapon') return Object.keys(S.weapons).length < 4 ? 70 : 40;
  return 30;
}
let vit = 0, soma = 0, nivs = 0, chefe = [], mortes = [];
let tacS = 0, tacP = 0;
for (let s = 1; s <= N; s++) {
  const S = LM.createGame(s * 104729, JSON.parse(process.env.BONUS || '{}'), { fase: +process.env.FASE || 1, heroi: process.env.HEROI || 'pescadora', dif: process.env.DIF || 'normal' }); let tb = null;
  while (S.state !== 'dead' && S.state !== 'win' && S.t < 480) {
    LM.update(S, bot(S), 1 / 60);
    if (S.state === 'levelup') { let bi = 0, bn = -1; S.offer.forEach((o, i) => { const n = nota(o, S); if (n > bn) { bn = n; bi = i; } }); LM.choose(S, bi); }
    if (S.boitata && tb === null) tb = S.t;
  }
  if (S.state === 'win') { vit++; chefe.push((S.t - tb - 1.5).toFixed(0) + 's'); } else mortes.push(S.t.toFixed(0));
  soma += S.t; nivs += S.player.level; tacS += S.tacacasSoltos || 0; tacP += S.tacacasPegos || 0;
  if (VERB) console.log(`seed ${s}: ${S.state} ${S.t.toFixed(0)}s nv ${S.player.level} armas ${Object.entries(S.weapons).map(([k, w]) => k + w.lvl).join(',')}`);
}
console.log(`vitórias ${vit}/${N}, tempo médio ${(soma / N).toFixed(0)}s, nível médio ${(nivs / N).toFixed(1)}, mortes em ${mortes.join(' ')}, Boitatá durou ${chefe.join(' ')}, tacacás por noite ${(tacS / N).toFixed(1)} soltos / ${(tacP / N).toFixed(1)} pegos`);
