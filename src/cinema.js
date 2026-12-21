// The gacha cut-in: the page dims, a slanted band with the skill's name slams across the screen,
// speed lines rush to the centre, then the skill fires into the dark. DOM for the dim and the text,
// WebGL for the speed lines. Returns the delay, in seconds, before the skill itself should fire.

import { KIND } from './batch.js';
import { rand } from './math.js';

const LEAD = .85;
let root = null, busy = false;

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensureRoot() {
  if (root?.isConnected) return root;
  root = document.createElement('div');
  root.setAttribute('aria-hidden', 'true');
  root.dataset.ougiCinema = '';
  Object.assign(root.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '2147482999', overflow: 'hidden', contain: 'strict' });
  document.documentElement.appendChild(root);
  return root;
}

/**
 * title: big text (a kanji name reads best). sub: small caption under it.
 * hold: seconds the page stays dimmed after the skill fires.
 * Returns 0 when a cut-in is already playing, so overlapping casts just fire.
 */
export function cutin(S, { title = '', sub = '', pal, hold = 2.4 } = {}) {
  if (busy || typeof document === 'undefined') return 0;
  busy = true;
  const still = reducedMotion(), css = pal?.css || '#fff', box = ensureRoot();
  const total = (LEAD + hold) * 1000;

  const dim = document.createElement('div');
  Object.assign(dim.style, { position: 'absolute', inset: '0', background: 'radial-gradient(120% 90% at 50% 50%, rgba(0,0,0,.5), rgba(0,0,0,.86))' });
  box.appendChild(dim);
  dim.animate([{ opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .72 }, { opacity: 0 }], { duration: total, easing: 'linear', fill: 'forwards' });

  const band = document.createElement('div');
  Object.assign(band.style, {
    position: 'absolute', left: '-20vw', right: '-20vw', top: '50%', height: 'clamp(120px, 24vh, 240px)', marginTop: 'calc(clamp(120px, 24vh, 240px) / -2)',
    display: 'grid', placeItems: 'center', alignContent: 'center', gap: '.4em',
    background: `linear-gradient(90deg, transparent, ${css}26 18%, ${css}55 50%, ${css}26 82%, transparent)`,
    borderTop: `2px solid ${css}`, borderBottom: `2px solid ${css}`, boxShadow: `0 0 40px ${css}66, inset 0 0 60px ${css}33`,
    rotate: '-7deg',
  });
  const t = document.createElement('div');
  t.textContent = title;
  Object.assign(t.style, {
    font: '900 clamp(56px, 11vw, 150px)/1 "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif', color: '#fff',
    textShadow: `0 0 18px ${css}, 0 0 46px ${css}, 0 4px 0 rgba(0,0,0,.4)`, whiteSpace: 'nowrap',
  });
  const s = document.createElement('div');
  s.textContent = sub;
  Object.assign(s.style, { font: '400 clamp(11px, 1.4vw, 15px)/1 "JetBrains Mono", ui-monospace, monospace', letterSpacing: '.6em', textTransform: 'uppercase', color: css, textShadow: `0 0 10px ${css}` });
  band.append(t, s);
  box.appendChild(band);

  const bandMs = (LEAD + .25) * 1000;
  if (still) band.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: bandMs, fill: 'forwards' });
  else {
    band.animate([
      { transform: 'translateX(-110%)', opacity: 1 },
      { transform: 'translateX(0)', offset: .16, easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: 'translateX(3%)', offset: .8 },
      { transform: 'translateX(110%)', opacity: .6 },
    ], { duration: bandMs, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' });
    t.animate([{ letterSpacing: '.7em', scale: 1.5, filter: 'blur(6px)' }, { letterSpacing: '.06em', scale: 1, filter: 'blur(0)', offset: .25 }, { letterSpacing: '.12em', scale: 1.04 }], { duration: bandMs, easing: 'ease-out', fill: 'forwards' });
  }

  // Speed lines rushing to the centre while the band is up.
  if (!still && S) {
    const B = S.batch, W = innerWidth, H = innerHeight, c = [W / 2, H / 2], R = Math.hypot(W, H) * .6;
    const lines = Array.from({ length: 70 }, () => ({ a: rand(0, Math.PI * 2), r: rand(.35, .7), l: rand(.12, .35), w: rand(.6, 2.4), sp: rand(1.4, 2.6) }));
    S.live(() => S.add(LEAD + .1, k => {
      const f = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
      for (const L of lines) {
        const r0 = R * (L.r + (1 - ((k * L.sp + L.a) % 1)) * .5), r1 = r0 - R * L.l, ca = Math.cos(L.a), sa = Math.sin(L.a);
        B.strip([[c[0] + ca * r0, c[1] + sa * r0, 0], [c[0] + ca * r1, c[1] + sa * r1, 0]], L.w, pal.hi, .7 * f, [1, 1, 1, 0], KIND.ENERGY, 'end');
      }
    }));
    S.after(LEAD - .05, () => { S.flash(.9); S.shake(14); });
  }

  setTimeout(() => { dim.remove(); band.remove(); }, total + 50);
  setTimeout(() => { busy = false; }, (LEAD + .4) * 1000);
  return LEAD;
}
