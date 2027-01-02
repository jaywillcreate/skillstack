// Keyboard, gamepad and thumbs, folded into one set of wishes.
export const keys = {}; const press = {};
export const inp = { steer: 0, gas: 0, brake: 0, drift: 0, nitro: 0, special: 0, touch: false, auto: false, tx: 0, tb: {} };
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'drift', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyE: 'special', KeyF: 'special', Enter: 'special' };
addEventListener('keydown', e => { const k = MAP[e.code]; if (k) { if (!keys[k]) press[k] = performance.now(); keys[k] = 1; } });
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; inp.tb = {}; inp.tx = 0; });
let padB = {};
export function poll(dt, playing) {
  let s = (keys.l ? 1 : 0) - (keys.r ? 1 : 0), g = keys.u ? 1 : 0, b = keys.d ? 1 : 0, dr = keys.drift, n = keys.nitro, sp = keys.special; const p = [...(navigator.getGamepads?.() || [])].find(x => x); const now = {};
  if (p) { const x = p.axes[0] || 0, B = i => p.buttons[i]?.value || 0; if (Math.abs(x) > .14) s = -Math.sign(x) * ((Math.abs(x) - .14) / .86) ** 1.3; if (B(14)) s = 1; if (B(15)) s = -1; g = Math.max(g, B(7)); b = Math.max(b, B(6)); dr ||= B(1) > .5; n ||= B(0) > .5 || B(5) > .5; sp ||= B(2) > .5 || B(3) > .5; now.start = B(9) > .5; }
  if (inp.touch) { if (inp.tx) s = -inp.tx; g = 1; if (inp.tb.brake) { b = 1; g = 0; } n ||= inp.tb.nitro; sp ||= inp.tb.special; dr ||= inp.tb.drift; }
  if (inp.auto && !b) g = 1;
  const r = s == 0 ? 11 : Math.sign(s) != Math.sign(inp.steer) ? 13 : 6.5; inp.steer += Math.max(-r * dt, Math.min(r * dt, s - inp.steer));
  inp.gas = g; inp.brake = b; inp.drift = dr ? 1 : 0; inp.nitro = n ? 1 : 0;
  if (sp && !inp._sp) inp.spAt = performance.now(); inp._sp = sp; inp.special = inp.spAt && performance.now() - inp.spAt < 350 ? 1 : 0; inp.pause = now.start && !padB.start; padB = now;
}
export const eat = () => { inp.spAt = 0; inp.special = 0; };
