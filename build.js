// src/ をまとめて1ファイルの index.html を作る（場面の画像は img/ に置き、ここで一覧を埋め込む）
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const src = path.join(__dirname, 'src');
const read = f => fs.readFileSync(f, 'utf8');
const js = ['core', 'ui'].flatMap(d => fs.readdirSync(path.join(src, d)).filter(f => f.endsWith('.js')).sort().map(f => read(path.join(src, d, f)))).join('\n');
const css = read(path.join(src, 'style.css'));
// 出力先：引数があればそのパス（例：node build.js index.html）、なければ dist/index.html
const out = path.resolve(__dirname, process.argv[2] || path.join('dist', 'index.html'));
const outDir = path.dirname(out);
// img/ にある画像の一覧（ファイルが変わったらキャッシュを更新できるよう、中身から短い印をつける）
const imgDir = path.join(__dirname, 'img');
const imgs = fs.existsSync(imgDir) ? fs.readdirSync(imgDir).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort() : [];
const art = {};
for (const f of imgs) {
  const buf = fs.readFileSync(path.join(imgDir, f));
  art[f.replace(/\.[^.]+$/, '')] = 'img/' + f + '?v=' + crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  if (path.resolve(outDir) !== path.resolve(__dirname)) { fs.mkdirSync(path.join(outDir, 'img'), { recursive: true }); fs.copyFileSync(path.join(imgDir, f), path.join(outDir, 'img', f)); }
}
const tpl = read(path.join(src, 'template.html'));
fs.mkdirSync(outDir, { recursive: true });
/* 日本版（index.html）と、メジャー版から始まる mlb.html を作る（中身は同じで、最初に選ばれているリーグだけ違う） */
function emit(file, mlb) {
  let html = tpl;
  const head = 'const ART_FILES = ' + JSON.stringify(art) + ';\n' + (mlb ? "const START_LEAGUE = 'mlb';\n" : '');
  if (mlb) html = html.replace('<html lang="ja">', '<html lang="ja" data-lg="mlb">').replace('<title>球団社長 プロ野球経営シミュレーション</title>', '<title>FRONT OFFICE｜メジャーリーグ経営シミュレーション</title>')
    .replace('<meta name="theme-color" content="#133F31">', '<meta name="theme-color" content="#07090C">')
    .replace(/<link rel="icon" href="[^"]*">/, '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 64 64\'%3E%3Crect width=\'64\' height=\'64\' rx=\'6\' fill=\'%2307090C\'/%3E%3Ccircle cx=\'32\' cy=\'32\' r=\'19\' fill=\'%23fff\'/%3E%3Cpath d=\'M20 22c5 6 5 14 0 20M44 22c-5 6-5 14 0 20\' stroke=\'%23E63946\' stroke-width=\'2.5\' fill=\'none\'/%3E%3C/svg%3E">')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="162試合・地区制・年俸調停・FA・ぜいたく税・ドラフトまで、メジャーリーグ球団のすべてを動かす経営シミュレーションゲーム">');
  html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => (head + js).replace(/<\/script/gi, '<\\/script'));
  fs.writeFileSync(file, html);
  console.log(path.relative(__dirname, file), (html.length / 1024).toFixed(0) + 'KB', '画像', imgs.length + '枚');
}
emit(out, false);
emit(path.join(outDir, 'mlb.html'), true);
