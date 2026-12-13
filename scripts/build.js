const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const isWin = process.platform === 'win32';
const tailwind = path.join(root, 'node_modules', '.bin', isWin ? 'tailwindcss.cmd' : 'tailwindcss');
// Static project: publish reviewed HTML and precompiled CSS, never source tools,
// credentials, templates or development previews. API functions are built by Vercel.
const pages = fs.readdirSync(root).filter(n => n.endsWith('.html') && !['produto-template.html','preview-cores.html'].includes(n));
for (const file of ['assets/js/script.js', 'api/legacy-redirect.js', 'gerar-paginas.js']) {
  execFileSync(process.execPath, ['--check', path.join(root, file)], {stdio:'inherit'});
}
JSON.parse(fs.readFileSync(path.join(root, 'assets/js/cardapio.json')));
execFileSync(tailwind, ['-i', 'assets/css/input.css', '-o', 'assets/css/styles.min.css', '--minify'], {cwd: root, stdio:'inherit', shell: isWin});
fs.rmSync(out, {recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for (const file of [...pages, 'produtos', 'assets', 'sitemap.xml', 'robots.txt', 'favicon.ico']) {
  fs.cpSync(path.join(root,file),path.join(out,file),{recursive:true});
}
for (const file of ['index.html','sitemap.xml','robots.txt','favicon.ico','assets/css/styles.min.css','assets/js/cardapio.json']) {
  if (!fs.statSync(path.join(out,file)).size) throw new Error('Empty build file: '+file);
}
console.log(`Built static production artifact: ${pages.length} root HTML pages + product pages and assets in dist/`);
