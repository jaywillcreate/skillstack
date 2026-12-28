// Pages and lists worked out from the catalog. Vercel makes them on every deploy (scripts/build.mjs);
// the local site makes them as they are asked for. They are never committed.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { versionDir } from './catalog.mjs';

async function walk(dir, at = '') {
  const out = [];
  for (const e of await readdir(join(dir, at), { withFileTypes: true })) {
    const p = at ? `${at}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await walk(dir, p)); else if (e.isFile()) out.push([p, (await stat(join(dir, p))).size]);
  }
  return out;
}
/** What the game's first page asks for by itself: enough to show honest loading progress before it opens. */
export function startFiles(html, files) {
  const size = new Map(files), out = new Map([['index.html', size.get('index.html') || 0]]);
  for (const [tag] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    if (/^<link/i.test(tag) && !/\brel\s*=\s*["']?(?:stylesheet|modulepreload)/i.test(tag)) continue;
    const url = tag.match(/\s(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/i), p = (url?.[1] ?? url?.[2] ?? '').replace(/^\.\//, '');
    if (size.has(p)) out.set(p, size.get(p));
  }
  return [...out];
}
/** Every file of one version with its size, and the ones it starts with. */
export async function fileList(root, id, version) {
  const dir = join(root, versionDir(id, version)), files = await walk(dir);
  return { bytes: files.reduce((n, f) => n + f[1], 0), start: startFiles(await readFile(join(dir, 'index.html'), 'utf8'), files), files: files.map(f => f[0]) };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SHARE = '<!-- share -->';
/** The home page with the title, text and picture that a shared link shows. `game` is null for the home page itself. */
export function sharePage(html, game, site) {
  if (!html.includes(SHARE)) throw new Error('public/index.html has lost its share marker.');
  const title = game ? `${game.title} on Skillstack` : 'Skillstack: every floor is another game', text = game ? game.line : 'Step into the elevator and pick a floor. Every floor is another free game, played right in your browser.';
  const image = site + (game ? game.share || game.poster || '/art/share/skillstack.jpg' : '/art/share/skillstack.jpg'), url = site + (game ? `/floor/${game.id}` : '/');
  const tags = [['property', 'og:type', 'website'], ['property', 'og:site_name', 'Skillstack'], ['property', 'og:title', title], ['property', 'og:description', text], ['property', 'og:url', url], ['property', 'og:image', image], ['property', 'og:image:alt', game?.posterAlt || title], ['name', 'twitter:card', 'summary_large_image']]
    .map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`).join('\n');
  return html.replace(SHARE, () => `${tags}\n<link rel="canonical" href="${esc(url)}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`).replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(text));
}
