// Copies the LSP Quest game (once called Brinco) from ~/Documents/Brinco Game into public/xavier, which
// is served at latinasweatproject.com/xavier (unlisted, noindex, shared by link).
//
//   node scripts/sync-brinco.mjs
//
// The game folder is the copy of record: edit there, run this, then push. The
// web copy only adds what a website needs: share card, icons, noindex, and a
// version on every script so phones never mix old and new files.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const game = process.env.BRINCO_DIR || resolve(root, '../../Brinco Game');
const out = process.env.BRINCO_OUT || join(root, 'public/xavier');
const url = 'https://latinasweatproject.com/xavier/';
// Chat apps remember an old share picture. When it changes, give the new one a new name here and below.
const SHARE = 'share-2.png';
const KEEP = [SHARE, 'icon-180.png', 'icon-192.png', 'icon-512.png'];

if (!existsSync(join(game, 'index.html'))) throw new Error('No game found in ' + game);
mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) if (!KEEP.includes(name)) rmSync(join(out, name), { recursive: true });

const scripts = [
  ...readdirSync(game).filter((name) => name.endsWith('.js')),
  ...readdirSync(join(game, 'story')).filter((name) => name.endsWith('.js')).map((name) => 'story/' + name),
];
const hash = createHash('sha1');
for (const name of scripts) {
  hash.update(readFileSync(join(game, name)));
  mkdirSync(dirname(join(out, name)), { recursive: true });
  cpSync(join(game, name), join(out, name));
}
const version = hash.digest('hex').slice(0, 8);

function swap(text, old, fresh) {
  if (text.split(old).length !== 2) throw new Error('Expected exactly one: ' + old);
  return text.replace(old, () => fresh);
}

const gameName = readFileSync(join(game, 'tweaks.js'), 'utf8').match(/gameName:\s*"([^"]+)"/)[1];
const about = 'Run, jump and spin through the true story of the Latina Sweat Project. Play it on a phone, tablet or computer.';
const head = (title) => `<title>${title}</title>
<meta name="description" content="${about}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#2b1b33">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${gameName}">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="game.webmanifest">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${gameName}: run, jump and spin">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${url}${SHARE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="LSP Quest: Margarita leaps over the game's golden title as a giant pink yoga mat rolls down a city street, bringing color back to gray houses, with Vanessa, Vero, Xochi and a surprised little cloud around her">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${url}${SHARE}">`;

for (const [name, title] of [['index.html', gameName], ['draw.html', 'Puppet Studio']]) {
  let page = readFileSync(join(game, name), 'utf8');
  page = swap(page, `<title>${title}</title>`, head(title));
  page = swap(page, 'That happens to every coder. Copy this message, paste it to Claude, and ask it to help you fix it.',
    'Close this page and open it again. If it keeps happening, show this message to a grown-up.');
  if (name === 'index.html') {                                  // the coding missions need the files on your own computer
    page = swap(page, '<p id="toMissions">Want to keep a change, or invent something new? <a href="learn.html">Make it yours</a></p>', '');
  }
  page = page.replace(/<script src="([^"]+\.js)"><\/script>/g, `<script src="$1?v=${version}"></script>`);
  writeFileSync(join(out, name), page);
}

writeFileSync(join(out, 'game.webmanifest'), JSON.stringify({
  name: gameName, short_name: gameName, description: about,
  start_url: './', scope: './', display: 'fullscreen', orientation: 'any',
  background_color: '#2b1b33', theme_color: '#2b1b33',
  icons: [192, 512].map((size) => ({ src: `icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
}, null, 2) + '\n');

const missing = KEEP.filter((name) => !existsSync(join(out, name)));
console.log(`Brinco copied: ${scripts.length} scripts, version ${version}.` + (missing.length ? ` Missing pictures: ${missing.join(', ')}` : ''));
