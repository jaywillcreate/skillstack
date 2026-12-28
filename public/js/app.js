// Installing Skillstack, and playing offline.
import { el } from './catalog.js';
import { sheet } from './controls.js';

export const worker = 'serviceWorker' in navigator ? navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
/** Asks the worker to keep a whole game for offline play. It skips games that are too big to keep quietly. */
export const keepOffline = async (id, version) => { if (!navigator.connection?.saveData) (await worker)?.active?.postMessage({ keep: { id, version } }); };
export const isKept = async (id, version) => { try { return !!await (await caches.has(`game:${id}:${version}`) ? (await caches.open(`game:${id}:${version}`)).match(`/built/${id}-${version}.json`) : null); } catch { return false; } };

export function installButton(b) {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (standalone) return;
  let ask = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; });
  addEventListener('appinstalled', () => { b.hidden = true; });
  if (ios) b.hidden = false;
  b.onclick = async () => {
    if (ask) { ask.prompt(); await ask.userChoice; ask = null; b.hidden = true; return; }
    sheet('Install Skillstack', el('ol', {}, el('li', {}, 'Tap the Share button in your browser.'), el('li', {}, 'Choose Add to Home Screen, then Add.')),
      el('p', {}, 'On iPhone and iPad the installed app keeps its own progress. If you have already played here, take a ticket first and hand it in inside the app.'), el('p', {}, el('a', { href: '/coat-check' }, 'Go to the coat check')));
  };
}
