// Testa o reaproveitamento de sprites (syncPool) com objetos falsos que guardam estado
const fs = require('fs'), vm = require('vm');
const ctx = { window: {}, console, Math, Date, performance: { now: () => 0 } };
ctx.window = ctx; ctx.Phaser = { Scene: class {}, Game: function (cfg) { ctx.cfg = cfg; }, BlendModes: { ADD: 1, NORMAL: 0 }, Math: { Clamp: (v, a, b) => Math.max(a, Math.min(b, v)) }, Scale: {}, AUTO: 0 };
vm.createContext(ctx);
for (const f of ['sheets', 'decor', 'audio', 'art', 'logic', 'game']) vm.runInContext(fs.readFileSync(__dirname + '/../src/' + f + '.js', 'utf8'), ctx);
ctx.startLendas();
const Cls = ctx.cfg.scene[0];
let criados = 0;
const sprite = k => ({ k, visible: true, destroyed: false, setVisible(v) { this.visible = v; return this; }, destroy() { this.destroyed = true; },
  anims: { isPaused: false, isPlaying: true, pause() { this.isPaused = true; this.isPlaying = false; }, resume() { this.isPaused = false; this.isPlaying = true; } } });
const eu = { estoque: {}, _seen: new Set() };
const map = new Map(), make = o => { criados++; return sprite(o.kind); }, upd = (sp, o) => { if (sp.k !== o.kind) throw new Error('sprite trocado: ' + sp.k + ' para ' + o.kind); if (!sp.visible) throw new Error('sprite escondido em uso'); };
const pool = Cls.prototype.syncPool;
let erros = 0, id = 1;
// 50 quadros com monstros nascendo e morrendo
let vivos = [];
for (let q = 0; q < 50; q++) {
  vivos = vivos.filter((o, i) => (i + q) % 3 !== 0);               // alguns morrem
  for (let i = 0; i < 5; i++) vivos.push({ id: id++, kind: ['visagem', 'porco', 'cobra'][i % 3] });
  try { pool.call(eu, vivos, map, o => o.kind, make, upd, (sp) => { sp.reset = (sp.reset || 0) + 1; }); } catch (e) { erros++; console.log(e.message); break; }
}
const estoque = Object.values(eu.estoque).reduce((a, b) => a + b.length, 0);
console.log('objetos lógicos criados:', id - 1, '| sprites criados:', criados, '| em uso:', map.size, '| no estoque:', estoque);
if (criados > map.size + estoque) { erros++; console.log('ERRO: sprites perdidos'); }
if ([...map.values()].some(s => !s.visible || s.anims.isPaused)) { erros++; console.log('ERRO: sprite em uso escondido/pausado'); }
if (Object.values(eu.estoque).flat().some(s => s.visible)) { erros++; console.log('ERRO: sprite do estoque visível'); }
// itens sem chave (baú) são destruídos, não guardados
const m2 = new Map(); pool.call(eu, [{ id: 999, kind: 'bau' }], m2, () => null, make, () => {}); const bau = m2.get(999); pool.call(eu, [], m2, () => null, make, () => {});
if (!bau.destroyed) { erros++; console.log('ERRO: baú não foi destruído'); }
console.log(erros ? 'FALHOU' : 'OK: estoque de sprites funciona');

// efeitos animados: respeitam o limite e reaproveitam
{
  let feitos = 0;
  const eu2 = { sheets: { fx_abate: { scale: 1 } }, fxPools: {}, leve: false,
    add: { sprite: () => { feitos++; const o = { visible: true, handlers: {} }; const p = new Proxy(o, { get(t, k) { if (k in t) return t[k]; if (k === 'setVisible') return v => { t.visible = v; return p; }; if (k === 'on') return (ev, fn) => { t.handlers[ev] = fn; return p; }; return () => p; } }); return p; } },
    addW: x => x };
  const fx = Cls.prototype.fxAnim;
  let ok = 0;
  for (let i = 0; i < 40; i++) if (fx.call(eu2, 'abate', 0, 0, {})) ok++;
  console.log('pedidos 40, mostrados', ok, 'sprites criados', feitos, '(limite 24)');
  if (ok !== 24 || feitos !== 24) { console.log('ERRO no limite de efeitos'); process.exitCode = 1; }
  // terminam a animação e liberam
  for (const s of eu2.fxPools.abate) s.handlers.animationcomplete();
  let ok2 = 0; for (let i = 0; i < 10; i++) if (fx.call(eu2, 'abate', 0, 0, {})) ok2++;
  console.log('depois de terminar: mostrados', ok2, 'sprites criados no total', feitos);
  if (feitos !== 24 || ok2 !== 10) { console.log('ERRO: não reaproveitou'); process.exitCode = 1; }
  eu2.leve = true; for (const s of eu2.fxPools.abate) s.handlers.animationcomplete();
  let ok3 = 0; for (let i = 0; i < 40; i++) if (fx.call(eu2, 'abate', 0, 0, {})) ok3++;
  console.log('modo leve: mostrados', ok3, '(limite ~10)');
}
