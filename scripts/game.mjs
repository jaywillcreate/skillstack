#!/usr/bin/env node
// Add game versions and switch between them from the terminal. Run `npm run game` for help.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workshop } from '../lib/workshop.mjs';
import { fsStore } from '../lib/store-fs.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), store = fsStore(root);
const HELP = `Skillstack games

  npm run game -- list
  npm run game -- add <game> <folder or file.html> <version> "What changed"
  npm run game -- add <game> <folder or file.html> <version> "What changed" --hold
        adds the version but leaves players on the current one
  npm run game -- switch <game> <version>
        moves players to any version, older or newer
  npm run game -- new <game> <folder or file.html> "Title" "One sentence about it"

Then commit and push. Vercel puts it live.`;

async function walk(dir, at = '') {
  const out = [];
  for (const e of await readdir(join(dir, at), { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === '__MACOSX' || e.name === 'node_modules') continue;
    const p = at ? `${at}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await walk(dir, p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}
async function gather(from) {
  const s = await stat(from).catch(() => { throw new Error(`Can't find ${from}`); });
  const list = s.isDirectory() ? (await walk(from)).map(p => [p, join(from, p)]) : [['index.html', from]];
  const files = [];
  for (const [path, full] of list) { const bytes = await readFile(full); files.push({ path, size: bytes.length, sha: await store.hold(bytes) }); }
  return files;
}
const ask = async body => { const r = await workshop({ body, store, password: null }); if (r.status !== 200) throw new Error(r.body.error); return r.body.catalog; };

const args = process.argv.slice(2), hold = args.includes('--hold'), [cmd, game, a, b, c] = args.filter(x => x !== '--hold');
try {
  if (cmd === 'list') {
    for (const g of (await store.read()).catalog.games) {
      console.log(`\n${g.title} (${g.id})`);
      for (const v of g.versions) console.log(`  ${v.version === g.live ? '*' : ' '} ${v.version}  ${v.date}  ${v.notes}`);
    }
    console.log('\n* is the version players get');
  } else if (cmd === 'add' && game && a && b) {
    const cat = await ask({ do: 'publish', game, version: b, notes: c, live: !hold, files: await gather(a) });
    console.log(`Added ${game} ${b}. Players get ${cat.games.find(g => g.id === game).live}.`);
  } else if (cmd === 'switch' && game && a) {
    await ask({ do: 'switch', game, version: a });
    console.log(`Players now get ${game} ${a}.`);
  } else if (cmd === 'new' && game && a && b) {
    await ask({ do: 'publish', newGame: { id: game, title: b, line: c }, version: '1.0.0', notes: 'First version on Skillstack', files: await gather(a) });
    console.log(`${b} has moved in. Add its controls, poster and save details in public/games/catalog.json.`);
  } else console.log(HELP);
} catch (e) { console.error(e.message); process.exitCode = 1; }
