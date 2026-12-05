// Recorta as folhas de enfeites do SpriteCook em peças separadas e gera src/decor.js
// Uso: node tools/recortar-enfeites.js
const sharp = require('/opt/npm-tools/node_modules/sharp');
const fs = require('fs');

// ordem esperada das peças (linha por linha, da esquerda para a direita)
const FOLHAS = {
  decor_chao: [
    { nome: 'arbusto', tipo: 'alto', peso: 3 }, { nome: 'arbusto', tipo: 'alto', peso: 3 },
    { nome: 'samambaia', tipo: 'alto', peso: 3 }, { nome: 'samambaia', tipo: 'alto', peso: 3 },
    { nome: 'pedra', tipo: 'alto', peso: 1.5 }, { nome: 'pedra', tipo: 'alto', peso: 1.5 },
    { nome: 'tronco', tipo: 'alto', peso: 0.6 }, { nome: 'cogumelo', tipo: 'chao', peso: 1.5, brilho: 0x38d0ff },
    { nome: 'cogumelo', tipo: 'chao', peso: 1.5, brilho: 0x38d0ff }, { nome: 'capim', tipo: 'chao', peso: 5 },
    { nome: 'capim', tipo: 'chao', peso: 5 }, { nome: 'flores', tipo: 'chao', peso: 2 },
  ],
  decor_rio: [
    { nome: 'vitoria', tipo: 'rio', peso: 3 }, { nome: 'vitoria', tipo: 'rio', peso: 3 },
    { nome: 'vitoria_flor', tipo: 'rio', peso: 1.5 }, { nome: 'folhas', tipo: 'rio', peso: 2 },
    { nome: 'junco', tipo: 'margem', peso: 3 }, { nome: 'junco', tipo: 'margem', peso: 3 },
    { nome: 'galho', tipo: 'rio', peso: 0.7 }, { nome: 'rabeta', tipo: 'canoa', peso: 0 },
  ],
};
// Fase 2 (Mata Fechada): folha própria, vira LM_DECOR_MATA
const FOLHAS_MATA = {
  decor_mata: [
    { nome: 'sapopema', tipo: 'alto', peso: 1.2 }, { nome: 'sapopema', tipo: 'alto', peso: 1.2 }, { nome: 'tronco', tipo: 'alto', peso: 0.7 },
    { nome: 'tronco', tipo: 'alto', peso: 0.6 }, { nome: 'tronco', tipo: 'alto', peso: 0.6 }, { nome: 'tronco', tipo: 'alto', peso: 0.6 },
    { nome: 'cogumelo', tipo: 'chao', peso: 1.5, brilho: 0x38d0ff }, { nome: 'cogumelo', tipo: 'chao', peso: 1.5, brilho: 0x38d0ff },
    { nome: 'samambaia', tipo: 'alto', peso: 3 }, { nome: 'samambaia', tipo: 'alto', peso: 3 },
    { nome: 'cupinzeiro', tipo: 'alto', peso: 0.8 }, { nome: 'espinheiro', tipo: 'alto', peso: 1.5 },
    { nome: 'bromelia', tipo: 'alto', peso: 1.5 }, { nome: 'castanhas', tipo: 'chao', peso: 1.2 },
  ],
};

async function recortar(arquivo, esperadas) {
  const { data, info } = await sharp(`assets/${arquivo}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, A = (x, y) => data[(y * W + x) * 4 + 3];
  const marca = new Int32Array(W * H).fill(-1);
  const comps = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (A(x, y) <= 20 || marca[y * W + x] >= 0) continue;
    const id = comps.length, pilha = [[x, y]];
    let x0 = x, y0 = y, x1 = x, y1 = y, n = 0;
    marca[y * W + x] = id;
    while (pilha.length) {
      const [cx, cy] = pilha.pop(); n++;
      if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (A(nx, ny) > 20 && marca[ny * W + nx] < 0) { marca[ny * W + nx] = id; pilha.push([nx, ny]); }
      }
    }
    comps.push({ x0, y0, x1, y1, n });
  }
  // junta pedaços próximos (cogumelos e flores soltinhos) e descarta poeira
  let caixas = comps.filter(c => c.n >= 4).map(c => ({ ...c }));
  const perto = (a, b, g) => a.x0 - g <= b.x1 && b.x0 - g <= a.x1 && a.y0 - g <= b.y1 && b.y0 - g <= a.y1;
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (let i = 0; i < caixas.length && !mudou; i++) for (let j = i + 1; j < caixas.length && !mudou; j++) {
      // só junta quando um dos pedaços é pequeno (cogumelos, flores soltas); dois objetos grandes ficam separados
      if (perto(caixas[i], caixas[j], 4) && Math.min(caixas[i].n, caixas[j].n) < 160) {
        const a = caixas[i], b = caixas[j];
        caixas[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), n: a.n + b.n };
        caixas.splice(j, 1); mudou = true;
      }
    }
  }
  caixas = caixas.filter(c => c.n >= 40);
  // ordena por linha e depois por coluna
  const alturaMedia = caixas.reduce((s, c) => s + (c.y1 - c.y0), 0) / Math.max(1, caixas.length);
  caixas.sort((a, b) => ((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2));
  const linhas = [];
  for (const c of caixas) {
    const cy = (c.y0 + c.y1) / 2, l = linhas.find(L => Math.abs(L.cy - cy) < alturaMedia * 0.6);
    if (l) l.itens.push(c); else linhas.push({ cy, itens: [c] });
  }
  const ordem = linhas.flatMap(L => L.itens.sort((a, b) => a.x0 - b.x0));
  fs.mkdirSync('assets/decor', { recursive: true });
  const saida = [];
  for (let i = 0; i < ordem.length; i++) {
    const c = ordem[i], w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1;
    const nome = `assets/decor/${arquivo}_${i}.png`;
    await sharp(`assets/${arquivo}.png`).extract({ left: c.x0, top: c.y0, width: w, height: h }).png().toFile(nome);
    const meta = ordem.length === esperadas.length ? esperadas[i] : { nome: 'enfeite', tipo: arquivo === 'decor_rio' ? 'rio' : 'chao', peso: 1 };
    saida.push(Object.assign({ src: nome, w, h }, meta));
  }
  console.log(`${arquivo}: ${ordem.length} peças (esperadas ${esperadas.length})`, ordem.length === esperadas.length ? 'ok' : 'classificação genérica');
  return saida;
}

(async () => {
  const todas = [], mata = [];
  for (const [arq, esp] of Object.entries(FOLHAS)) todas.push(...await recortar(arq, esp));
  for (const [arq, esp] of Object.entries(FOLHAS_MATA)) if (fs.existsSync(`assets/${arq}.png`)) mata.push(...await recortar(arq, esp));
  const js = '// Gerado por tools/recortar-enfeites.js: enfeites do mapa recortados das folhas do SpriteCook\n' +
    '(function (root) {\n  root.LM_DECOR = ' + JSON.stringify(todas, null, 2).replace(/\n/g, '\n  ') + ';\n' +
    '  root.LM_DECOR_MATA = ' + JSON.stringify(mata, null, 2).replace(/\n/g, '\n  ') + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n';
  fs.writeFileSync('src/decor.js', js);
  console.log('src/decor.js com', todas.length, 'enfeites da Beira do Rio e', mata.length, 'da Mata Fechada');
})();
