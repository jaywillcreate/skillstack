// Runs on Vercel after the catalog check: a page for each floor, so shared links show the right game, and file lists for loading and offline play.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG } from '../lib/catalog.mjs';
import { fileList, sharePage } from '../lib/build.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), pub = p => join(root, 'public', p), env = process.env;
const host = env.VERCEL_ENV === 'production' ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_URL, site = host ? `https://${host}` : 'http://localhost:4173';
const { games } = JSON.parse(await readFile(join(root, CATALOG), 'utf8')), home = await readFile(pub('index.html'), 'utf8');
await mkdir(pub('floor'), { recursive: true }); await mkdir(pub('built'), { recursive: true });
for (const g of games) {
  await writeFile(pub(`floor/${g.id}.html`), sharePage(home, g, site));
  for (const v of g.versions) await writeFile(pub(`built/${g.id}-${v.version}.json`), JSON.stringify(await fileList(root, g.id, v.version)));
}
if (env.VERCEL) await writeFile(pub('index.html'), sharePage(home, null, site)); // only on Vercel's copy, so your own file stays as you wrote it
console.log(`Made ${games.length} floor pages for ${site}.`);
