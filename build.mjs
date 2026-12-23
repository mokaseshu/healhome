import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, rmSync, mkdirSync } from 'node:fs';
import { DISHES, COND, sign } from './src/data.js';

const url = 'https://mokaseshu.github.io/healhome/';
const v = process.env.V || Date.now().toString(36);
const out = 'docs/';
const logo = (n) => read(`src/logo/${n}.svg`, 'utf8').replace(' xmlns="http://www.w3.org/2000/svg"', '').replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"');

const ROOMS = [
  ['hospital', 'Hospital ward, Hyderabad', 'Day four after surgery.', 'Family in Guntur', 270, 1.8, 'A man in a blue hospital gown smiles down at a steel plate of rice, dal and green beans'],
  ['hostel', 'Hostel room, Bengaluru', 'First job, kidney diet.', 'Family in Vijayawada', 640, 2.4, 'A young woman in a green kurta eats at her desk as the sun sets over the city'],
  ['elder', 'Her own house, Vijayawada', 'Living alone with diabetes.', 'Son in Hyderabad', 275, 1.2, 'A grey-haired woman in a beetroot sari eats at her table beside a steel tiffin'],
  ['office', 'Office, Chennai', 'Night shift, heart diet.', 'Family in Nellore', 175, 3.1, 'A man in a white shirt eats at his office desk with city lights behind him']
];
const tall = '(max-aspect-ratio:1/1),(max-width:760px) and (min-height:481px)';
const rooms = ROOMS.map(
  ([id, place, who, kin, far, near, alt], i) => `<article class="room r${i + 1}">
        <picture><source media="${tall}" srcset="assets/img/room/${id}-p.webp"><source media="(max-width:1300px)" srcset="assets/img/room/${id}-m.webp"><img src="assets/img/room/${id}.webp" alt="${alt}" width="2300" height="1267" loading="lazy" decoding="async"></picture>
        <div class="cap">
          ${i ? '<p class="h2" aria-hidden="true">Same table. Different rooms.</p>' : '<h2>Same table. Different rooms.</h2>'}
          <div><h3>${place}</h3><p>${who}</p>
            <ul class="far"><li><span>${kin}</span> <b>${far} km</b><i style="--l:${(far / 640).toFixed(3)}"></i></li><li class="near"><span>The cook</span> <b>${near} km</b><i></i></li></ul>
          </div>
        </div>
      </article>`
).join('\n      ');

const order = ['palak', 'fruit', 'idli', 'veg', 'pumpkin', 'ragi', 'sprouts', 'cauli', 'fish', 'lauki', 'walnut', 'khichdi', 'methi', 'apple', 'daliya', 'chickensoup', 'cabbage', 'brice', 'dalsoup', 'egg', 'oats', 'kfish'];
const by = Object.fromEntries(DISHES.map((d) => [d.id, d]));
if (order.length !== DISHES.length || order.some((id) => !by[id])) throw new Error('lane order does not match the menu');
const plate = (id) => `<a class="dish" href="app/#/order/${id}"><span><img src="assets/img/dish/${id}.webp" alt="" width="480" height="480" loading="lazy" decoding="async"></span><b>${by[id].name}</b></a>`;
const diets = Object.entries(COND).map(([k, c], i) => `<label><input type="radio" name="diet" value="${k}"${i ? '' : ' checked'}>${sign(k)}<span>${c.label}</span></label>`).join('');

const parts = {
  url,
  v,
  rooms,
  diets,
  hops: ['Hospital', 'Hostel', 'Her house', 'Office'].map((l, i) => `<button type="button" aria-pressed="${!i}">${l}</button>`).join(''),
  burger: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 9.500 12 4.500l8.500 5M5 14.200h14M5 19h14"/></svg>',
  'lane-a': order.slice(0, 11).map(plate).join(''),
  'lane-b': order.slice(11).map(plate).join(''),
  'logo-one': logo('one-colour'),
  'logo-primary': logo('primary'),
  'logo-reversed': logo('reversed'),
  'symbol-reversed': logo('symbol-reversed'),
  'symbol': logo('symbol')
};
const fill = (s) => s.replace(/\{\{([\w-]+)\}\}/g, (m, k) => {
  if (!(k in parts)) throw new Error('missing part ' + k);
  return parts[k];
});

rmSync(out + 'assets/js', { recursive: true, force: true });
mkdirSync(out + 'assets/js', { recursive: true });
mkdirSync(out + 'assets/css', { recursive: true });
mkdirSync(out + 'app', { recursive: true });
await build({ entryPoints: ['src/home.js', 'src/app/app.js'], entryNames: '[name]', chunkNames: '[name]-[hash]', outdir: out + 'assets/js', bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2020', legalComments: 'linked', logLevel: 'warning' });
const css = async (files, name) => {
  const r = await build({ stdin: { contents: files.map((f) => read(f, 'utf8')).join('\n'), loader: 'css' }, minify: true, write: false, target: 'es2021' });
  write(out + 'assets/css/' + name, r.outputFiles[0].text);
};
await css(['src/base.css', 'src/home.css'], 'home.css');
await css(['src/base.css', 'src/app/app.css'], 'app.css');
await css(['src/base.css', 'src/lost.css'], 'lost.css');
write(out + 'index.html', fill(read('src/index.html', 'utf8')));
for (const [a, b] of [['src/app/index.html', 'app/index.html'], ['src/404.html', '404.html']]) write(out + b, fill(read(a, 'utf8')));
write(out + 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
write(out + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url><url><loc>${url}app/</loc></url></urlset>\n`);
write(out + 'manifest.webmanifest', JSON.stringify({ name: 'HealHome', short_name: 'HealHome', description: 'Home-cooked meals for medical diets', start_url: './app/', scope: './', display: 'standalone', background_color: '#f7b718', theme_color: '#f7b718', icons: [{ src: 'assets/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/img/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'assets/img/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
write(out + '.nojekyll', '');
console.log('built', v);
