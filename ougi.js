// Ougi VFX — gacha-game ultimate effects for the web. MIT.
// <script type="module" src="ougi.js"></script> registers the elements;
// import { ougi } from './ougi.js' for the script API.

import { getStage } from './src/stage.js';
import { palette, PALETTES } from './src/palette.js';
import { MOVES, MOVE_NAMES, perform } from './src/moves.js';
import { SHAPES } from './src/morph.js';
import { CIRCLE_STYLES } from './src/circle.js';
import './src/elements.js';
import { sound } from './src/audio.js';

const point = p => {
  if (p instanceof Element) { const r = p.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, 0]; }
  if (Array.isArray(p)) return [p[0], p[1], 0];
  if (p && typeof p.x === 'number') return [p.x, p.y, 0];
  return [innerWidth / 2, innerHeight / 2, 0];
};

/**
 * Cast any skill by name. Ranged skills (beam, dragon, missiles) fly from `from` to `to`;
 * the rest go off on `to`. Points are elements, [x, y] or {x, y} in viewport px.
 * o: { color, size, charge (seconds of wind-up, beam and nova), onImpact(at, i),
 *      cinematic: true | false | 'auto' (default: the cut-in plays for epic skills), muted: true to cast silently }
 */
function cast(name, from, to, o = {}) {
  const S = getStage(), m = MOVES[name];
  if (!S || !m) return false;
  const opts = { color: m.color, charge: m.charge, ...o };
  const f = point(from), t = to == null ? f : point(to);
  perform(S, name, f, t, { pal: palette(opts.color), u: S.u * (opts.size || 1), charge: opts.charge, onImpact: opts.onImpact, quiet: !!opts.muted }, opts.cinematic);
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
  /** Sound effects: ougi.sound.enabled = false mutes everything; ougi.sound.volume is 0..1. Audio starts after the first click or key press. */
  sound,
  flash(v = 1) { getStage()?.flash(v); },
  shake(px = 12) { getStage()?.shake(px); },
  wave(at, strength = 1) { const S = getStage(), p = point(at); S?.here(() => S.wave(p[0], p[1], strength)); },
  /**
   * shakePage: also shake document.body (off by default).
   * juice: 0..1 scales flashes, shake and shockwaves; density: 0..1 scales particle counts;
   * exposure scales the brightness of everything.
   * anchor: 'page' (default) keeps effects where they were cast as the page scrolls; 'screen' pins them to the viewport.
   * Lower both when many effects play at once.
   */
  configure({ shakePage, juice, density, exposure, anchor, sound: snd, volume } = {}) {
    if (snd != null) sound.enabled = !!snd;
    if (volume != null) sound.volume = volume;
    const S = getStage();
    if (!S) return;
    if (shakePage != null) S.config.shakePage = !!shakePage;
    if (juice != null) S.config.juice = Math.max(0, +juice);
    if (density != null) S.config.density = Math.max(0, +density);
    if (exposure != null) S.config.exposure = Math.max(0, +exposure);
    if (anchor === 'page' || anchor === 'screen') S.config.anchor = anchor;
  },
  palette,
};

// ougi.beam(from, to, o), ougi.nova(at, o), ougi.dragon(from, to, o), …
for (const name of MOVE_NAMES) ougi[name] = MOVES[name].ranged ? (from, to, o) => cast(name, from, to, o) : (at, o) => cast(name, at, at, o);

export { MOVES };
export default ougi;
