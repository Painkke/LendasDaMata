const sharp = require('/opt/npm-tools/node_modules/sharp');
const { PAL, ART } = require('../src/art.js');
const PX = 6, pad = 8;
const keys = Object.keys(ART);
const items = keys.map(k => { const rows = ART[k]; const w = Math.max(...rows.map(r => r.length)); return { k, rows, w, h: rows.length }; });
let W = 0, H = 0, x = pad, y = pad, rowH = 0; const pos = [];
const maxW = 1100;
for (const it of items) { const iw = it.w * PX, ih = it.h * PX; if (x + iw > maxW) { x = pad; y += rowH + pad; rowH = 0; } pos.push({ ...it, x, y }); x += iw + pad; rowH = Math.max(rowH, ih); W = Math.max(W, x); }
H = y + rowH + pad;
const buf = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) { buf[i*4]=27; buf[i*4+1]=36; buf[i*4+2]=51; buf[i*4+3]=255; }
const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
for (const p of pos) p.rows.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch === '.' || ch === ' ') return; const c = PAL[ch]; if (!c) { console.log('cor faltando', ch, 'em', p.k); return; } const [r,g,b] = hex(c); for (let dy=0;dy<PX;dy++) for (let dx=0;dx<PX;dx++){ const i=((p.y+ry*PX+dy)*W + p.x+rx*PX+dx)*4; buf[i]=r;buf[i+1]=g;buf[i+2]=b; } }));
sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toFile('test/art-preview.png').then(() => console.log('ok', W, H));
