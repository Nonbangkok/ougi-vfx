// Ougi VFX — gacha-game ultimate effects for the web. MIT.
// <script type="module" src="ougi.js"></script> registers the elements;
// import { ougi } from './ougi.js' for the script API.

import { getStage } from './src/stage.js';
import { palette, PALETTES } from './src/palette.js';
import { MOVES, MOVE_NAMES } from './src/moves.js';
import { SHAPES } from './src/morph.js';
import { CIRCLE_STYLES } from './src/circle.js';
import './src/elements.js';

const point = p => {
  if (p instanceof Element) { const r = p.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, 0]; }
  if (Array.isArray(p)) return [p[0], p[1], 0];
  if (p && typeof p.x === 'number') return [p.x, p.y, 0];
  return [innerWidth / 2, innerHeight / 2, 0];
};

/**
 * Cast any skill by name. Ranged skills (beam, dragon, missiles) fly from `from` to `to`;
 * the rest go off on `to`. Points are elements, [x, y] or {x, y} in viewport px.
 * o: { color, size, charge (seconds of wind-up, beam and nova), onImpact(at, i) }
 */
function cast(name, from, to, o = {}) {
  const S = getStage(), m = MOVES[name];
  if (!S || !m) return false;
  const opts = { color: m.color, charge: m.charge, ...o };
  const f = point(from), t = to == null ? f : point(to);
  m.cast(S, f, t, { pal: palette(opts.color), u: S.u * (opts.size || 1), charge: opts.charge, onImpact: opts.onImpact });
  return true;
}

export const ougi = {
  /** False when the browser has no WebGL2: every call then does nothing. */
  get supported() { return !!getStage(); },
  cast,
  /** Names of every skill, palette, morph shape and circle style. */
  skills: MOVE_NAMES,
  colors: PALETTES,
  shapes: SHAPES,
  circles: CIRCLE_STYLES,
  flash(v = 1) { getStage()?.flash(v); },
  shake(px = 12) { getStage()?.shake(px); },
  wave(at, strength = 1) { const S = getStage(), p = point(at); S?.wave(p[0], p[1], strength); },
  /** shakePage: also shake document.body (off by default). */
  configure({ shakePage } = {}) { const S = getStage(); if (S && shakePage != null) S.config.shakePage = !!shakePage; },
  palette,
};

// ougi.beam(from, to, o), ougi.nova(at, o), ougi.dragon(from, to, o), …
for (const name of MOVE_NAMES) ougi[name] = MOVES[name].ranged ? (from, to, o) => cast(name, from, to, o) : (at, o) => cast(name, at, at, o);

export { MOVES };
export default ougi;
