// The gacha cut-in: the page dims, a slanted band with the skill's name slams across the screen,
// speed lines rush to the centre, then the skill fires into the dark. DOM for the dim and the text,
// WebGL for the speed lines. Returns the delay, in seconds, before the skill itself should fire.

import { KIND } from './batch.js';
import { rand } from './math.js';
import { sfx } from './audio.js';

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
 * grand: the finale version: letterbox bars, a first band reading 奥義 sweeps the other way,
 * then the name, with a longer wind-up.
 * Returns 0 when a cut-in is already playing, so overlapping casts just fire.
 */
export function cutin(S, { title = '', sub = '', pal, hold = 2.4, grand = false } = {}) {
  if (busy || typeof document === 'undefined') return 0;
  busy = true;
  const still = reducedMotion(), css = pal?.css || '#fff', box = ensureRoot();
  const lead = grand ? 1.5 : LEAD, pre = grand ? .62 : 0, total = (lead + hold) * 1000;
  sfx(S, 'cutin', grand);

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
  if (pre) band.style.opacity = '0';
  box.appendChild(band);

  if (grand) {
    // letterbox bars close in, a thin white slice crosses, and a first band reading 奥義 sweeps the other way
    for (const top of [true, false]) {
      const bar = document.createElement('div');
      Object.assign(bar.style, { position: 'absolute', left: 0, right: 0, height: '13vh', background: '#000', [top ? 'top' : 'bottom']: 0, borderBottom: top ? `1px solid ${css}` : '', borderTop: top ? '' : `1px solid ${css}` });
      box.appendChild(bar);
      bar.animate([{ transform: `translateY(${top ? -100 : 100}%)` }, { transform: 'translateY(0)', offset: .08 }, { transform: 'translateY(0)', offset: .8 }, { transform: `translateY(${top ? -100 : 100}%)` }], { duration: total, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      setTimeout(() => bar.remove(), total + 50);
    }
    const first = document.createElement('div');
    Object.assign(first.style, {
      position: 'absolute', left: '-20vw', right: '-20vw', top: '50%', height: 'clamp(70px, 13vh, 130px)', marginTop: 'calc(clamp(70px, 13vh, 130px) / -2)',
      display: 'grid', placeItems: 'center', rotate: '9deg', background: `linear-gradient(90deg, transparent, #fff1 20%, ${css}44 50%, #fff1 80%, transparent)`,
      borderTop: '1px solid #fff', borderBottom: '1px solid #fff',
      font: '900 clamp(36px, 7vw, 90px)/1 "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif', color: '#fff', letterSpacing: '.5em', textShadow: `0 0 20px ${css}, 0 0 50px ${css}`,
    });
    first.textContent = '奥義';
    box.appendChild(first);
    first.animate(still ? [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }] : [
      { transform: 'translateX(110%)' }, { transform: 'translateX(0)', offset: .25, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'translateX(-4%)', offset: .8 }, { transform: 'translateX(-110%)', opacity: .5 },
    ], { duration: (pre + .2) * 1000, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' });
    setTimeout(() => first.remove(), (pre + .3) * 1000);
    const slice = document.createElement('div');
    Object.assign(slice.style, { position: 'absolute', left: '-10vw', right: '-10vw', top: '50%', height: '3px', background: '#fff', boxShadow: `0 0 20px #fff, 0 0 40px ${css}`, rotate: '-7deg', transformOrigin: 'left center' });
    box.appendChild(slice);
    slice.animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .5 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 300, delay: (pre - .12) * 1000, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
    setTimeout(() => { slice.remove(); band.style.opacity = ''; }, pre * 1000);
  }

  const bandMs = (lead - pre + .25) * 1000;
  if (still) band.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: bandMs, delay: pre * 1000, fill: 'both' });
  else {
    band.animate([
      { transform: 'translateX(-110%)', opacity: 1 },
      { transform: 'translateX(0)', offset: .16, easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: 'translateX(3%)', offset: .8 },
      { transform: 'translateX(110%)', opacity: .6 },
    ], { duration: bandMs, delay: pre * 1000, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'both' });
    t.animate([{ letterSpacing: '.7em', scale: 1.5, filter: 'blur(6px)' }, { letterSpacing: '.06em', scale: 1, filter: 'blur(0)', offset: .25 }, { letterSpacing: '.12em', scale: 1.04 }], { duration: bandMs, delay: pre * 1000, easing: 'ease-out', fill: 'both' });
  }

  // Speed lines rushing to the centre while the band is up.
  if (!still && S) {
    const B = S.batch, W = innerWidth, H = innerHeight, c = [W / 2, H / 2], R = Math.hypot(W, H) * .6;
    const lines = Array.from({ length: grand ? 110 : 70 }, () => ({ a: rand(0, Math.PI * 2), r: rand(.35, .7), l: rand(.12, .35), w: rand(.6, 2.4), sp: rand(1.4, 2.6) }));
    S.live(() => S.add(lead + .1, k => {
      const f = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
      for (const L of lines) {
        const r0 = R * (L.r + (1 - ((k * L.sp + L.a) % 1)) * .5), r1 = r0 - R * L.l, ca = Math.cos(L.a), sa = Math.sin(L.a);
        B.strip([[c[0] + ca * r0, c[1] + sa * r0, 0], [c[0] + ca * r1, c[1] + sa * r1, 0]], L.w, pal.hi, .7 * f, [1, 1, 1, 0], KIND.ENERGY, 'end');
      }
    }));
    if (grand) S.after(pre - .05, () => { S.flash(.5); S.shake(10); });
    S.after(lead - .05, () => { S.flash(grand ? 1.2 : .9); S.shake(grand ? 22 : 14); });
  }

  setTimeout(() => { dim.remove(); band.remove(); }, total + 50);
  setTimeout(() => { busy = false; }, (lead + .4) * 1000);
  return lead;
}
