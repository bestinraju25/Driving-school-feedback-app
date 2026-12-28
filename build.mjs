// node build.mjs        -> dist/  (for Cloudflare Pages)
// node build.mjs demo   -> demo.html, one self-contained sample page with no server
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const demo = process.argv[2] === 'demo', rd = f => fs.readFileSync(f, 'utf8'), hash = rd('family-key.sha256').trim();
const run = async (entry, o) => (await build({ entryPoints: [entry], bundle: true, minify: true,  write: false, outdir: 'dist', format: 'esm', target: 'es2022', ...o, loader: { '.mp3': 'base64', ...o?.loader } })).outputFiles;
if (demo) {
  const css = (await run('src/all.css', { loader: { '.woff2': 'dataurl', '.woff': 'empty' } }))[0].text, js = (await run('src/main.js'))[0].text.replace(/<\/script/g, '<\\/script');
  const D = { info: globalThis.process?.env.N ? { mother_ml: 'അനു', father_ml: 'അരുൺ' } : {}, results: { boy: 7, girl: 9, boyNames: [{ name: 'ആദി', n: 2 }, { name: 'Neil', n: 1 }], girlNames: [{ name: 'Honey', n: 3 }, { name: 'മിയ', n: 1 }] } };
  fs.writeFileSync('demo.html', rd('src/index.html').replace('<!--CSS-->', () => `<meta name="claude:search" content="A Malayalam invitation page for a seventh month baby ceremony in a honey bee theme. Guests scroll through a 3D flight into a beehive, guess boy or girl and suggest baby names. Sample version with made-up counts."><style>${css}</style>`).replace('<!--JS-->', () => `<script>window.DEMO=${JSON.stringify(D)}</script><script type="module">${js}</script>`));
} else {
  fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist/f', { recursive: true });
  for (const f of await run('src/all.css', { loader: { '.woff2': 'file', '.woff': 'empty' }, assetNames: 'f/[name]-[hash]', publicPath: '/' })) fs.writeFileSync(f.path.endsWith('.css') ? 'dist/f/all.css' : f.path, f.contents);
  for (const n of ['main', 'family']) for (const f of await run(`src/${n}.js`)) fs.writeFileSync(`dist/f/${n}.js`, f.contents);
  fs.copyFileSync('src/poster.jpg', 'dist/f/poster.jpg');
  // page, styles and code travel as one file, so a guest never gets a mix of two versions
  const css = rd('dist/f/all.css');
  for (const [n, j] of [['index', 'main'], ['family', 'family']]) { const js = rd(`dist/f/${j}.js`).replace(/<\/script/g, '<\\/script'); fs.writeFileSync(`dist/${n}.html`, rd(`src/${n}.html`).replace('<!--CSS-->', () => `<style>${css}</style>`).replace('<!--JS-->', () => `<script type="module">${js}</script>`)); }
  // all.css, main.js and family.js also stay in dist/f for phones that still hold the page from before 28 December 2026
  fs.writeFileSync('dist/_worker.js', rd('src/worker.js').replace('__KEY_HASH__', hash));
}
