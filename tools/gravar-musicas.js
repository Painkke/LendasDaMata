// grava 24 s de cada música em WAV (precisa de: npm i playwright, e de um Chrome)
// uso: node tools/gravar-musicas.js   → divulgacao/musicas/*.wav (converta para mp3 com ffmpeg, se quiser)
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: fs.readFileSync(require('path').join(__dirname, '../src/audio.js'), 'utf8') });
  for (const [nome, fase, chefe] of [['Beira do Rio', 1, 0], ['Mata Fechada', 2, 0], ['Mata Fechada - chefe', 2, 1]]) {
    const b64 = await page.evaluate(async ([fase, chefe]) => {
      const SR = 32000, DUR = 24, real = new OfflineAudioContext(2, SR * DUR, SR);
      const ctx = new Proxy(real, { get(t, k) { if (k === 'currentTime') return 0; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
      const som = new window.LMSom.constructor(); som.init(ctx); som.estiloMusica(fase); som.intensidade = chefe;
      som.musicaOn = true; som.proxPasso = 0.05; som.vento(); som.agendar(DUR - 0.5);
      const buf = await real.startRendering(), n = buf.length, out = new DataView(new ArrayBuffer(44 + n * 4));
      const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
      out.setUint32(24, SR, true); out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 4, true);
      const L = buf.getChannelData(0), R = buf.getChannelData(1);
      for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * 1.6)) * 32767, true); out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * 1.6)) * 32767, true); }
      let s = ''; const u = new Uint8Array(out.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
    }, [fase, chefe]);
    fs.writeFileSync(require('path').join(__dirname, '../divulgacao/musicas/', nome + '.wav'), Buffer.from(b64, 'base64'));
  }
  await browser.close();
})();
