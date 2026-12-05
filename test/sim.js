// Simula partidas com um jogador robô para testar a lógica e o balanceamento
const LM = require('../src/logic.js');

function bot(S) {
  const p = S.player;
  let fx = 0, fy = 0;
  for (const e of S.enemies) {
    const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy;
    if (d2 < 220 * 220) { const w = 1 / (d2 + 400); fx += dx * w; fy += dy * w; }
  }
  for (const f of S.eprojs) { const dx = p.x - f.x, dy = p.y - f.y, d2 = dx * dx + dy * dy; if (d2 < 120 * 120) { const w = 3 / (d2 + 100); fx += dx * w; fy += dy * w; } }
  // fica longe das bordas e da água
  fx += (S.floodX + 260 - p.x) > 0 ? 0.004 : 0;
  fx += (LM.CFG.W / 2 - p.x) * 0.000004; fy += (LM.CFG.H / 2 - p.y) * 0.000004;
  // pega almas por perto quando está calmo
  let g = null, gd = 1e12;
  for (const gm of S.gems) { const d = (gm.x - p.x) ** 2 + (gm.y - p.y) ** 2; if (d < gd) { gd = d; g = gm; } }
  const danger = Math.hypot(fx, fy);
  if (g && gd < 400 * 400) { const d = Math.sqrt(gd) || 1; const w = danger < 0.004 ? 0.01 : 0.002; fx += (g.x - p.x) / d * w; fy += (g.y - p.y) / d * w; }
  // gira em volta quando cercado (kiting)
  fx += -fy * 0.6; fy += fx * 0.6;
  const l = Math.hypot(fx, fy);
  return l > 1e-6 ? { dx: fx / l, dy: fy / l } : { dx: 0, dy: 0 };
}

function run(seed, verbose) {
  const S = LM.createGame(seed);
  const dt = 1 / 60;
  const seen = new Set(); let minHp = 999; let maxEnemies = 0; const log = [];
  let frames = 0;
  while (S.state !== 'dead' && S.state !== 'win' && S.t < 480) {
    LM.update(S, bot(S), dt);
    frames++;
    if (S.state === 'levelup') { log.push(`${S.t.toFixed(0)}s nv${S.player.level}: ${S.offer.map(o => o.title + ' ' + o.tag).join(' | ')}`); LM.choose(S, 0); }
    for (const ev of S.events) seen.add(ev.type === 'banner' ? 'banner:' + ev.text : ev.type);
    minHp = Math.min(minHp, S.player.hp);
    maxEnemies = Math.max(maxEnemies, S.enemies.length);
    // sanidade
    for (const e of S.enemies) if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || Number.isNaN(e.hp)) throw new Error('NaN em inimigo ' + e.kind);
    if (!Number.isFinite(S.player.x)) throw new Error('NaN na jogadora');
    if (frames % 3600 === 0 && verbose) console.log(`  t=${S.t.toFixed(0)}s hp=${S.player.hp.toFixed(0)}/${S.player.maxHp} nv=${S.player.level} inimigos=${S.enemies.length} kills=${S.kills} armas=${Object.entries(S.weapons).map(([k, w]) => k + w.lvl).join(',')}`);
  }
  return { seed, state: S.state, t: S.t.toFixed(0), level: S.player.level, kills: S.kills, minHp: minHp.toFixed(0), maxEnemies, seen: [...seen], log, weapons: S.weapons };
}

const N = +process.argv[2] || 6;
const res = [];
for (let s = 1; s <= N; s++) { const r = run(s * 7919, s === 1); res.push(r); console.log(`seed ${r.seed}: ${r.state} aos ${r.t}s, nível ${r.level}, ${r.kills} abates, menor vida ${r.minHp}, pico ${r.maxEnemies} monstros`); }
console.log('\nEventos vistos (seed 1):', res[0].seen.join(' / '));
console.log('\nPrimeiras escolhas (seed 1):\n' + res[0].log.slice(0, 6).join('\n'));
