// Building blocks the skills are made of. Each one schedules itself on the stage timeline.

import { sfx } from './audio.js';
import { KIND } from './batch.js';
import { rand, pick, lerp, easeOut, easeIn, randUnit } from './math.js';

const WHITE = [2.6, 2.6, 2.6];

export function ring(S, c, col, R, dur, { grow = true, tilt = null, thick = .02, I = 1 } = {}) {
  S.add(dur, k => {
    const r = grow ? lerp(R * .15, R, easeOut(k)) : lerp(R, R * .03, easeIn(k));
    const a = (grow ? 1 - k : k) * I;
    if (tilt == null) S.batch.billboard(c, r, r, 0, col, a, [thick], KIND.RING);
    else S.batch.plane(c, r, tilt, 0, col, a, [thick], KIND.RING);
  });
}

export function shell(S, c, col, r0, r1, dur, { rim = 2, core = 0, I = 1.4 } = {}) {
  S.add(dur, k => {
    const r = r0 + (r1 - r0) * easeOut(k);
    S.batch.billboard(c, r, r, 0, col, I * Math.pow(1 - k, 2), [rim, core], KIND.SHELL);
  });
}

export function glowFlash(S, c, R, col, I, dur, { tilt = null, pow = 2.2 } = {}) {
  if (I >= 1.1 && dur <= .5) sfx(S, 'hit', c[0]);
  S.add(dur, k => {
    const a = I * (1 - k);
    if (tilt == null) S.batch.billboard(c, R, R, 0, col, a, [pow], KIND.GLOW);
    else S.batch.plane(c, R, tilt, 0, col, a, [pow], KIND.GLOW);
  });
}

export function burst(S, c, n, { speed = [100, 600], colors = [WHITE], size = [3, 8], life = [.4, 1.2], drag = .95, grav = 0, up = 0 } = {}) {
  n = Math.ceil(n * S.density);
  for (let i = 0; i < n; i++) {
    const d = randUnit(), s = rand(...speed);
    S.particles.emit(c[0], c[1], c[2], d[0] * s, d[1] * s + up, d[2] * s, { life: rand(...life), size: rand(...size), color: pick(colors), drag, grav });
  }
}

export function boltPts(a, b, disp = .22, iter = 6) {
  let pts = [a.slice(), b.slice()], d = Math.hypot(b[0] - a[0], b[1] - a[1]) * disp;
  for (let it = 0; it < iter; it++) {
    const np = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      np.push([(p[0] + q[0]) / 2 + rand(-d, d) * .7, (p[1] + q[1]) / 2 + rand(-d, d) * .7, (p[2] + q[2]) / 2], q);
    }
    pts = np;
    d *= .55;
  }
  return pts;
}

export function bolt(S, a, b, col, { r = 3, glowR = 10, branches = 2, life = .16 } = {}) {
  if (r > 1.2 || life > .2) sfx(S, 'crack', b[0]);
  const main = boltPts(a, b), paths = [[main, 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < branches; i++) {
    const s = main[(Math.random() * main.length * .75) | 0], len = L * rand(.15, .35);
    let dx = rand(-1, 1), dy = rand(.3, 1);
    const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    paths.push([boltPts(s, [s[0] + dx * len, s[1] + dy * len, s[2]], .3, 4), .6]);
  }
  const core = [2, 2, 2];
  S.add(life, k => {
    if (Math.random() > .85) return;
    const al = 1 - k * k;
    for (const [pts, sc] of paths) {
      S.batch.strip(pts, glowR * 2 * sc, col, .7 * al * sc, [6, 0, 30, 0], KIND.ENERGY);
      S.batch.strip(pts, r * 2 * sc, core, al, [6, 1.5, 30, 0], KIND.ENERGY);
    }
  });
}

// A column of light rising from ground point g: radius r, height h (px), on a floor tipped by `tilt`.
export function pillar(S, g, r, h, col, { dur = 1.6, rate = 6, I = .6, tilt = 1.26, u = 60, end } = {}) {
  sfx(S, 'roar', Math.min(2.2, dur), g[0]);
  ring(S, g, col, r * 3.2, .6, { tilt });
  const st = Math.sin(tilt);
  S.add(dur, k => {
    const up = easeOut(Math.min(1, k * dur / .25)), fade = k > .7 ? 1 - (k - .7) / .3 : 1;
    const w = r * (1 + (1 - up) * .9) * (.3 + .7 * fade);
    S.batch.strip([g, [g[0], g[1] - h * up, g[2]]], w * 2, col, fade * I * (1 + (1 - up) * 1.5), [h / (r * 6), .3, 9, 1.3], KIND.ENERGY);
    S.batch.plane(g, r * 3, tilt, 0, col, fade * 1.1, [2.2], KIND.GLOW);
    const n = Math.round(rate * S.density + Math.random() - .5);
    for (let i = 0; i < n; i++) {
      S.particles.emit(g[0] + rand(-r, r), g[1] - rand(0, u), g[2] + rand(-r, r) * st, rand(-.3, .3) * u, -rand(4, 11) * u, 0,
        { life: rand(.5, 1.1), size: rand(.04, .1) * u, color: col, drag: .99 });
    }
  }, end);
}

// Manga focus lines rushing into a point for a moment.
export function focusLines(S, c, col, R, dur = .3) {
  sfx(S, 'slash', c[0]);
  const lines = Array.from({ length: 40 }, () => ({ a: rand(0, Math.PI * 2), r: rand(.45, .8), w: rand(.5, 2) }));
  S.add(dur, k => {
    const f = 1 - k;
    for (const L of lines) {
      const ca = Math.cos(L.a), sa = Math.sin(L.a), r0 = R * 1.4, r1 = R * (L.r - k * .2);
      S.batch.strip([[c[0] + ca * r0, c[1] + sa * r0, 0], [c[0] + ca * r1, c[1] + sa * r1, 0]], L.w * 2, col, .6 * f, [1, 1, 1, 0], KIND.ENERGY, 'end');
    }
  });
}
