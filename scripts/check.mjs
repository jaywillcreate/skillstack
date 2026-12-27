// Runs before every deploy: a broken catalog stops the deploy, and players keep the site they have.
import { access, readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG, checkCatalog, versionDir } from '../lib/catalog.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const there = p => access(join(root, p)).then(() => true, () => false);
const cat = JSON.parse(await readFile(join(root, CATALOG), 'utf8')), bad = checkCatalog(cat);
for (const g of cat.games) {
  if (g.poster && !await there('public' + g.poster)) bad.push(`${g.id}: poster ${g.poster} is missing`);
  for (const v of g.versions) if (!await there(`${versionDir(g.id, v.version)}/index.html`)) bad.push(`${g.id} ${v.version}: files are missing`);
  for (const d of await readdir(join(root, 'public/games', g.id)).catch(() => [])) if (!d.startsWith('.') && !g.versions.some(v => v.version === d)) bad.push(`${g.id}: folder ${d} is not in the catalog`);
}
if (bad.length) { console.error('The catalog has problems:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`Catalog is fine: ${cat.games.length} games, ${cat.games.reduce((n, g) => n + g.versions.length, 0)} versions.`);
