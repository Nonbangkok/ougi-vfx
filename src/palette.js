// Colours are linear HDR multipliers: values above 1 glow and feed the bloom.

const PAL = {
  cyan: { main: [.4, 1, 2.6], deep: [.2, .55, 2], hi: [1.6, 2, 2.6], sparks: [[2.5, 2.5, 2.6], [.5, 1.3, 2.6], [1.4, .6, 2.4]], css: '#6cf' },
  gold: { main: [2.4, 1.5, .45], deep: [2.2, 1.1, .3], hi: [2.6, 2.3, 1.4], sparks: [[2.4, 1.6, .5], [2.6, 2.2, 1.2], [2.6, 1.1, .3], [2.6, 2.6, 2.4]], css: '#ffc861' },
  violet: { main: [1.5, .6, 2.8], deep: [1, .35, 2.4], hi: [2.2, 1.6, 2.8], sparks: [[2.4, 1.8, 2.8], [1.5, .6, 2.8], [.8, .5, 2.8]], css: '#b98cff' },
  crimson: { main: [2.8, .5, .35], deep: [2.2, .25, .2], hi: [2.8, 1.6, 1.1], sparks: [[2.8, 1.4, .8], [2.8, .5, .35], [2.6, 2.2, 1.6]], css: '#ff6b5e' },
  jade: { main: [.45, 2.5, 1.1], deep: [.25, 1.8, .7], hi: [1.6, 2.6, 1.8], sparks: [[2, 2.6, 2], [.45, 2.5, 1.1], [1.6, 2.6, .6]], css: '#5ee6a0' },
  rose: { main: [2.7, .85, 1.6], deep: [2.2, .45, 1.2], hi: [2.8, 1.9, 2.3], sparks: [[2.8, 2.2, 2.5], [2.7, .85, 1.6], [2.6, 1.4, 2.6]], css: '#ff8fc8' },
  ember: { main: [2.8, 1.1, .3], deep: [2.4, .55, .15], hi: [2.8, 2.1, 1.1], sparks: [[2.8, 2.2, 1.2], [2.8, 1.3, .4], [2.6, .6, .2]], css: '#ff9a3c' },
  frost: { main: [1.1, 1.9, 2.8], deep: [.5, 1.2, 2.6], hi: [2.2, 2.5, 2.8], sparks: [[2.6, 2.7, 2.8], [1.1, 1.9, 2.8], [1.8, 2.2, 2.8]], css: '#a8dcff' },
  holy: { main: [2.6, 2.2, 1.4], deep: [2.3, 1.6, .8], hi: [2.8, 2.7, 2.4], sparks: [[2.8, 2.8, 2.6], [2.6, 2.2, 1.4], [2.6, 1.8, .9]], css: '#fff0c2' },
};

export const PALETTES = Object.keys(PAL);

const cache = new Map();

export function palette(name) {
  name = String(name || 'cyan').trim().toLowerCase();
  if (PAL[name]) return PAL[name];
  if (cache.has(name)) return cache.get(name);
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(name);
  if (!m) return PAL.cyan;
  let h = m[1];
  if (h.length === 3) h = [...h].map(x => x + x).join('');
  const lin = [0, 2, 4].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const mx = Math.max(...lin, 1e-3);
  const main = lin.map(v => v / mx * 2.6);
  const p = { main, deep: main.map(v => v * .8), hi: main.map(v => v * .5 + 1.3), sparks: [main.map(v => v * .5 + 1.3), main, [2.6, 2.6, 2.6]], css: '#' + h };
  cache.set(name, p);
  return p;
}
