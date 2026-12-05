// Renderiza o som num Chrome sem tela (OfflineAudioContext) e mede volumes
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: fs.readFileSync('src/audio.js', 'utf8') });
  const res = await page.evaluate(async () => {
    const SR = 44100, DUR = 30;
    const real = new OfflineAudioContext(2, SR * DUR, SR);
    let fakeT = 0;
    const ctx = new Proxy(real, { get(t, k) { if (k === 'currentTime') return fakeT; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
    const som = window.LMSom;
    som.init(ctx);
    // música do começo ao fim
    som.musicaOn = true; som.proxPasso = 0.05; som.agendar(DUR - 1);
    const eventos = [
      [1, 'arpao'], [1.3, 'acerto'], [1.5, 'abate'], [2, 'abate_visagem'], [2.5, 'tercado'], [3, 'rede'], [3.5, 'boto'],
      [4, 'lamparina'], [5, 'nivel'], [6.5, 'dano'], [7.5, 'investida'], [8.5, 'matinta'], [9, 'assobio'], [10.5, 'sumico'],
      [11.5, 'item'], [12.5, 'bau'], [13.5, 'aviso'], [17, 'pororoca'], [20, 'boitata'], [22, 'cuspe'], [24, 'vitoria'], [26.5, 'derrota'],
    ];
    for (const [t, n] of eventos) { fakeT = t; som.tocar(n); }
    // tempestade: 300 abates e almas em 2 segundos (o limite de repetição tem que segurar)
    for (let i = 0; i < 300; i++) { fakeT = 27.5 + i * (2 / 300); som.tocar(i % 2 ? 'abate' : 'alma'); som.tocar('acerto'); }
    const buf = await real.startRendering();
    const L = buf.getChannelData(0);
    let peak = 0, nan = 0;
    const janelas = [];
    for (let w = 0; w < DUR * 2; w++) {
      let s = 0, p = 0;
      for (let i = w * SR / 2; i < (w + 1) * SR / 2; i++) { const v = L[i]; if (Number.isNaN(v)) nan++; s += v * v; p = Math.max(p, Math.abs(v)); }
      janelas.push({ t: w / 2, rms: Math.sqrt(s / (SR / 2)), pico: p });
      peak = Math.max(peak, p);
    }
    return { peak, nan, janelas };
  });
  await browser.close();
  console.log('pico geral', res.peak.toFixed(3), '| amostras inválidas', res.nan);
  const db = v => (20 * Math.log10(Math.max(v, 1e-6))).toFixed(1);
  for (const j of res.janelas) if (j.t % 1 === 0 || j.pico > 0.6) console.log(`t=${String(j.t).padStart(4)}s  rms ${db(j.rms).padStart(6)} dB  pico ${j.pico.toFixed(2)}`);
})();
