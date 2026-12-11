// rode antes: node build.mjs
// página de teste visual: o jogo numa caixa de celular em pé (375x700), de lado (740x340) ou em tela cheia
import fs from 'fs';
const src = fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const marca = '<div id="carregando">Carregando a mata...</div>';
if (!src.includes(marca)) throw new Error('marca não achada');
const extra = `
<style>
  body.pe #jogo { inset: auto; top: 6px; left: calc(50% - 188px); width: 375px; height: 700px; box-shadow: 0 0 0 2px #3a3a4a; }
  body.deitado #jogo { inset: auto; top: 6px; left: calc(50% - 370px); width: 740px; height: 340px; box-shadow: 0 0 0 2px #3a3a4a; }
  #tam { position: fixed; left: 8px; bottom: 8px; z-index: 9; font: 13px monospace; padding: 6px 10px; background: #222; color: #ddd; border: 1px solid #555; border-radius: 6px; cursor: pointer; }
</style>
<button id="tam">Modo: celular em pé</button>
<script>
(function () {
  const modos = [['pe', 'celular em pé'], ['deitado', 'celular deitado'], ['', 'PC']];
  let i = 0;
  const pôr = () => { document.body.className = modos[i][0]; document.getElementById('tam').textContent = 'Modo: ' + modos[i][1]; };
  document.getElementById('tam').onclick = () => { i = (i + 1) % modos.length; pôr(); };
  pôr();
})();
try { localStorage.setItem('lm_som', '0'); localStorage.setItem('lm_vila', JSON.stringify({ moedas: 1200, nivel: {}, venceu: { 1: true } })); localStorage.setItem('lm_escolha', JSON.stringify({ fase: 1, heroi: 'pescadora' })); } catch (e) {}
</script>`;
fs.writeFileSync(new URL('../dist/teste-visual.html', import.meta.url), src.replace(marca, marca + extra));
console.log('ok', fs.statSync(new URL('../dist/teste-visual.html', import.meta.url)).size);
