// Keeps games on this computer. Used by the command line and by `npm run dev`.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, access, copyFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { CATALOG, Refused } from './catalog.mjs';

export function fsStore(root) {
  const inside = p => {
    const full = resolve(root, p);
    if (!full.startsWith(resolve(root, 'public') + sep)) throw new Refused(`Not writing outside the site: ${p}`);
    return full;
  };
  const held = sha => join(root, '.workshop', sha);
  return {
    kind: 'local',
    async read() { return { catalog: JSON.parse(await readFile(join(root, CATALOG), 'utf8')), at: null }; },
    async hold(bytes) {
      const sha = createHash('sha1').update(bytes).digest('hex');
      await mkdir(join(root, '.workshop'), { recursive: true });
      await writeFile(held(sha), bytes);
      return sha;
    },
    /** The catalog is swapped in last, so a write that fails half way never becomes the current version. */
    async commit({ files, catalog }) {
      for (const f of files) {
        const to = inside(f.path);
        if (f.isNew !== false && await access(to).then(() => true, () => false)) throw new Refused(`${f.path} already exists. Versions are never overwritten.`);
        await mkdir(dirname(to), { recursive: true });
        await copyFile(held(f.sha), to);
      }
      const to = inside(CATALOG);
      await writeFile(to + '.new', catalog);
      await rename(to + '.new', to);
    }
  };
}
