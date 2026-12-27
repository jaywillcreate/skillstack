// Turns what was dropped (a zip, a folder or one HTML file) into a list of { path, bytes }.
const JUNK = p => p.split('/').some(s => s.startsWith('.') || s === '__MACOSX' || s === 'node_modules' || s === 'Thumbs.db');

async function unzip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), bad = () => new Error('That zip could not be read. Try zipping the folder again.');
  let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw bad();
  const n = v.getUint16(e + 10, true), out = []; let p = v.getUint32(e + 16, true), total = 0;
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw bad();
    const how = v.getUint16(p + 10, true), packed = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    const path = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)).replaceAll('\\', '/');
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (path.endsWith('/') || JUNK(path)) continue;
    if ((total += size) > 300e6) throw new Error('That zip unpacks to more than 300 MB.');
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u.subarray(from, from + packed);
    if (how !== 0 && how !== 8) throw bad();
    out.push({ path, bytes: how ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : raw });
  }
  return out;
}
const bytesOf = async f => new Uint8Array(await f.arrayBuffer());
function tidy(files) {
  files = files.filter(f => !JUNK(f.path));
  // A zip or folder often wraps everything in one outer folder. Take that off.
  while (files.length && !files.some(f => f.path === 'index.html') && files.every(f => f.path.includes('/') && f.path.split('/')[0] === files[0].path.split('/')[0])) files = files.map(f => ({ ...f, path: f.path.slice(f.path.indexOf('/') + 1) }));
  if (!files.some(f => f.path === 'index.html')) { const h = files.filter(f => /^[^/]+\.html?$/i.test(f.path)); if (h.length === 1) h[0].path = 'index.html'; else throw new Error('No index.html found. Choose the folder that holds the game’s first page.'); }
  return files;
}
export async function fromFiles(list) {
  list = [...list];
  if (list.length === 1 && /\.zip$/i.test(list[0].name)) return tidy(await unzip(await list[0].arrayBuffer()));
  return tidy(await Promise.all(list.filter(f => !JUNK(f.webkitRelativePath || f.name)).map(async f => ({ path: f.webkitRelativePath || f.name, bytes: await bytesOf(f) }))));
}
export async function fromDrop(items) {
  const roots = [...items].map(i => i.webkitGetAsEntry?.()).filter(Boolean), out = [];
  const walk = async (e, at) => {
    if (e.isFile) { const f = await new Promise((y, n) => e.file(y, n)); out.push({ path: at + e.name, file: f }); }
    else { const r = e.createReader(); for (;;) { const b = await new Promise((y, n) => r.readEntries(y, n)); if (!b.length) break; for (const x of b) await walk(x, at + e.name + '/'); } }
  };
  for (const r of roots) if (!JUNK(r.name)) await walk(r, '');
  if (out.length === 1 && /\.zip$/i.test(out[0].path)) return fromFiles([out[0].file]);
  return tidy(await Promise.all(out.filter(f => !JUNK(f.path)).map(async f => ({ path: f.path, bytes: await bytesOf(f.file) }))));
}
