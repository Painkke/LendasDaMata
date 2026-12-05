// Gera dist/index.html com tudo dentro de um arquivo só (para publicar e jogar no celular)
import fs from 'fs';
const html = fs.readFileSync('index.html', 'utf8');
// as imagens de assets/ entram no arquivo como data: (a página publicada não carrega arquivos de fora)
const embed = code => code.replace(/(['"])assets\/([\w\/-]+\.png)\1/g, (m, q, f) => fs.existsSync('assets/' + f) ? `${q}data:image/png;base64,${fs.readFileSync('assets/' + f).toString('base64')}${q}` : m);
const inline = ['src/sheets.js', 'src/decor.js', 'src/audio.js', 'src/art.js', 'src/logic.js', 'src/game.js'].map(f => `<script>\n/* ${f} */\n${embed(fs.readFileSync(f, 'utf8'))}\n</script>`).join('\n');
const out = html.replace(/<!--SCRIPTS-->[\s\S]*<!--\/SCRIPTS-->/, inline);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', out);
console.log('dist/index.html', (out.length / 1024).toFixed(1) + ' KB');
