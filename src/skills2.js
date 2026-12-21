// More ultimates. Every skill here takes (S, from, to, o): `from` is the caster, `to` the target.
// Most only use `to`; dragon and missiles fly from one to the other.

import { KIND } from './batch.js';
import { rand, pick, clamp, lerp, easeIn, easeOut, easeIO, planePoint } from './math.js';
import { ring, shell, glowFlash, burst, bolt, focusLines } from './prims.js';
import { MagicCircle, glyphTextures } from './circle.js';
import { sprite } from './sprites.js';

const WHITE = [2.6, 2.6, 2.6];
const FLOOR = 1.26;
const TAU = Math.PI * 2;
export const many = (S, n) => Math.max(0, Math.round(n * S.density + Math.random() - .5));
export const bez = (a, b, c, t) => [0, 1, 2].map(i => (1 - t) * (1 - t) * a[i] + 2 * (1 - t) * t * b[i] + t * t * c[i]);
// How high above c a sky effect can sit and still be on screen.
export const above = (c, want, floor) => Math.max(floor, Math.min(want, c[1] - floor));
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// A smaller version of the beam's impact, scaled by k.
export function boom(S, at, o, k = 1, i = 0) {
  const { pal, u } = o;
  S.wave(at[0], at[1], .8 * k, .8); S.flash(.8 * k); S.ca(.02 * k); S.shake(11 * k);
  if (k >= 1.4) S.rays(at[0], at[1], .25 * k, .5 + .3 * k);
  if (k >= 2 && !S.reduced) focusLines(S, at, pal.hi, 3.2 * u * k, .28);
  shell(S, at, pal.main, .2 * u, 2 * u * k, .5, { rim: 2, core: .5, I: 1.1 });
  ring(S, at, pal.hi, 2.6 * u * k, .5, { tilt: FLOOR });
  glowFlash(S, at, 2.2 * u * k, pal.main, 1, .6);
  burst(S, at, Math.round(800 * k), { speed: [2 * u, 10 * u * Math.sqrt(k)], colors: [WHITE, pal.main, pal.hi], size: [.04 * u, .1 * u], life: [.35, 1.1], drag: .94, grav: 4 * u, up: -2 * u });
  o.onImpact?.(at, i);
}

export function circleAt(S, c, R, tilt, pal, dur, I = .75) {
  const mc = new MagicCircle(S, Math.random() * 1e9 | 0), reveal = [0, 0, 0, 0], rot = [0, 1, 2, 3];
  S.add(dur, (k, dt) => {
    const t = k * dur;
    for (let i = 0; i < 4; i++) { reveal[i] = clamp(t * 2.2 - i * .25, 0, 1); rot[i] += dt * (i % 2 ? -.7 : .5) * (1 + k * 2); }
    mc.draw(c, R, { tilt, reveal, rot, color: pal.main, I: I * (t > dur - .5 ? (dur - t) / .5 : 1) });
  }, () => mc.dispose());
}

// ---- meteor: five burning rocks rain down on the target ----
export function meteor(S, from, at, o) {
  const { pal, u } = o, B = S.batch, P = S.particles, n = 5;
  for (let i = 0; i < n; i++) S.after(i * .3 + rand(0, .08), () => {
    const last = i === n - 1, k = last ? 1.7 : .9;
    const end = last ? at.slice() : planePoint(at, FLOOR, rand(-3, 3) * u, rand(-2, 2) * u);
    const start = [end[0] + rand(5, 7.5) * u, end[1] - rand(10, 12) * u, 0], r = (last ? .85 : .5) * u;
    S.add(.55, (q, dt) => {
      const e = easeIn(q) * .6 + q * .4, p = lerp3(start, end, e), tail = lerp3(start, end, Math.max(0, e - .38));
      B.strip([tail, p], r * 3.2, pal.deep, .55, [5, .1, 14, 0], KIND.ENERGY, 'start');
      B.strip([tail, p], r * 1.4, pal.hi, .9, [6, 1, 18, 0], KIND.ENERGY, 'start');
      B.billboard(p, r, r, 0, pal.hi, 1.3, [1.2, 1.5], KIND.SHELL);
      B.billboard(p, r * 3, r * 3, 0, pal.main, .7, [2.2], KIND.GLOW);
      const m = many(S, 26 * dt * 60);
      for (let j = 0; j < m; j++) {
        const s = rand(1, 5) * u;
        P.emit(p[0] + rand(-r, r), p[1] + rand(-r, r), rand(-r, r), (start[0] - end[0]) / 12 * rand(.2, 1) + rand(-1, 1) * u, -s * .4, rand(-1, 1) * u,
          { life: rand(.25, .6), size: rand(.05, .14) * u * (last ? 1.4 : 1), color: pick(pal.sparks), drag: .92, grav: -3 * u });
      }
    }, () => {
      boom(S, end, o, k, i);
      glowFlash(S, end, 3.5 * u * k, pal.deep, .9, 1.4, { tilt: FLOOR });
    });
  });
}

// ---- glacier: rings of ice spikes burst out of the floor ----
function spike(S, g, h, w, lean, pal, u) {
  const B = S.batch, l = Math.hypot(lean, 1), dx = lean / l, dy = -1 / l;
  burst(S, g, 50, { speed: [1 * u, 5 * u], colors: [WHITE, pal.hi], size: [.03 * u, .07 * u], life: [.3, .7], drag: .93, grav: 9 * u, up: -3 * u });
  S.add(2.2, k => {
    const t = k * 2.2, grow = easeOut(clamp(t / .16, 0, 1)), fade = t > 1.8 ? 1 - (t - 1.8) / .4 : 1;
    const tip = [g[0] + dx * h * grow, g[1] + dy * h * grow, g[2]];
    B.strip([g, tip], w * 2, pal.main, .8 * fade, [2, .9, .4, 0], KIND.ENERGY, 'end');
    B.strip([g, tip], w * .7, pal.hi, fade, [3, 1.6, .3, 0], KIND.ENERGY, 'end');
  }, () => {
    const mid = [g[0] + dx * h * .5, g[1] + dy * h * .5, g[2]];
    burst(S, mid, 60, { speed: [1 * u, 5 * u], colors: [WHITE, pal.hi, pal.main], size: [.03 * u, .09 * u], life: [.4, 1], drag: .95, grav: 10 * u });
  });
}

export function glacier(S, from, at, o) {
  const { pal, u } = o, c = at, P = S.particles;
  ring(S, c, pal.hi, 6.5 * u, .9, { tilt: FLOOR, thick: .012 });
  glowFlash(S, c, 6 * u, pal.deep, .5, 2.6, { tilt: FLOOR });
  const rings = [[0, 1, 4.2, .9], [1.4, 7, 2.2, .4], [2.6, 11, 1.6, .32], [3.8, 15, 1.1, .26]];
  rings.forEach(([rr, cnt, h, w], ri) => {
    for (let j = 0; j < cnt; j++) {
      const a = j / cnt * TAU + rand(-.2, .2) + ri, g = planePoint(c, FLOOR, Math.cos(a) * rr * u, Math.sin(a) * rr * u);
      S.after(ri * .13 + rand(0, .06), () => {
        spike(S, g, h * rand(.75, 1.2) * u, w * u * rand(.8, 1.2), ri ? Math.cos(a) * .55 : 0, pal, u);
        if (j === 0) { S.shake(8 + ri * 3); S.wave(c[0], c[1], .5, .6); S.flash(.4); o.onImpact?.(c, ri); }
      });
    }
  });
  S.add(3, (k, dt) => {
    const m = many(S, 6 * dt * 60);
    for (let i = 0; i < m; i++) P.emit(c[0] + rand(-6, 6) * u, c[1] - rand(4, 7) * u, rand(-2, 2) * u, rand(-.5, .5) * u, rand(1, 2) * u, 0,
      { life: rand(1.5, 3), size: rand(.04, .08) * u, color: pick([WHITE, pal.hi]), drag: .99, alpha: .8 });
  });
}

// ---- slash: a flurry of crescent cuts, then a final X ----
function cut(S, c, ang, L, pal, u, I) {
  const B = S.batch, dx = Math.cos(ang), dy = Math.sin(ang), bend = L * .22 * (Math.random() < .5 ? 1 : -1), pts = [];
  for (let s = 0; s <= 20; s++) {
    const t = s / 20, x = (t - .5) * L, off = bend * (1 - (2 * t - 1) ** 2);
    pts.push([c[0] + dx * x - dy * off, c[1] + dy * x + dx * off, 0]);
  }
  S.add(.36, k => {
    const sweep = easeOut(Math.min(1, k / .3)), fade = 1 - easeIn(k), m = Math.max(2, Math.ceil(pts.length * sweep));
    const seg = pts.slice(0, m);
    B.strip(seg, .7 * u * I, pal.deep, .6 * fade, [4, 0, 20, 0], KIND.ENERGY, 'mid');
    B.strip(seg, .22 * u * I, pal.hi, fade, [4, 1.8, 20, 0], KIND.ENERGY, 'mid');
  });
  for (let i = 0; i < many(S, 60 * I); i++) {
    const p = pts[(Math.random() * pts.length) | 0], s = rand(2, 8) * u;
    S.particles.emit(p[0], p[1], 0, dx * s * pick([-1, 1]) + rand(-1, 1) * u, dy * s + rand(-2, 1) * u, rand(-1, 1) * u,
      { life: rand(.2, .5), size: rand(.03, .07) * u, color: pick([WHITE, pal.main, pal.hi]), drag: .9, grav: 5 * u });
  }
  S.flash(.35 * I); S.shake(6 * I); S.ca(.012 * I);
}

export function slash(S, from, at, o) {
  const { pal, u } = o, c = at, n = 8;
  for (let i = 0; i < n; i++) S.after(i * .085, () => { cut(S, c, rand(0, Math.PI), rand(3, 4.2) * u, pal, u, 1); if (i % 2 === 0) o.onImpact?.(c, i / 2); });
  S.after(n * .085 + .28, () => {
    cut(S, c, Math.PI * .25, 7 * u, pal, u, 1.8);
    cut(S, c, Math.PI * .75, 7 * u, pal, u, 1.8);
    boom(S, c, o, 1.3, n);
    S.wave(c[0], c[1], 1.2, 1); S.shake(22);
  });
}

// ---- singularity: an accretion disk swallows light, then bursts ----
export function singularity(S, from, at, o) {
  const { pal, u } = o, c = at, P = S.particles, B = S.batch, T = 2.3;
  let rot = 0, pull = 0;
  S.wave(c[0], c[1], -.8, 1.2);
  S.add(T, (k, dt) => {
    rot += dt * (1.5 + k * 9);
    const grow = easeOut(Math.min(1, k * 3)), shrink = k > .85 ? 1 - (k - .85) / .15 * .85 : 1, s = grow * shrink;
    for (let i = 0; i < 5; i++) B.plane(c, (1.6 + i * .75) * u * s, 1.2, rot * (1 - i * .15), i % 2 ? pal.main : pal.hi, .55 - i * .08, [.025 + i * .008], KIND.RING);
    B.plane(c, 5 * u * s, 1.2, 0, pal.deep, .45, [1.4], KIND.GLOW);
    const hr = .95 * u * s;
    B.billboard(c, hr, hr, 0, pal.hi, 1.4, [10, 0], KIND.SHELL);
    B.billboard(c, hr * 1.6, hr * 1.6, 0, pal.main, .7, [.03], KIND.RING);
    const m = many(S, dt * 2400);
    for (let i = 0; i < m; i++) P.orbitIn(c, rand(2.5, 8) * u, { life: rand(.5, 1.1), size: rand(.03, .09) * u, color: pick(pal.sparks), turns: rand(1, 2.2) });
    S.shake(2 + k * 7);
    if ((pull += dt) > .45) { pull = 0; S.wave(c[0], c[1], -.5, .8); }
  }, () => {
    S.flash(2); S.ca(.05); S.shake(30); S.wave(c[0], c[1], 1.7, 1.2);
    S.after(.15, () => S.wave(c[0], c[1], .9, 1));
    shell(S, c, pal.main, .2 * u, 7 * u, 1.1, { rim: 2.4, I: .9 });
    ring(S, c, pal.hi, 9 * u, 1, { tilt: 1.2, thick: .015 });
    ring(S, c, WHITE, 5 * u, .6);
    burst(S, c, 4000, { speed: [3 * u, 20 * u], colors: pal.sparks.concat([WHITE]), size: [.04 * u, .12 * u], life: [.6, 1.8], drag: .95 });
    glowFlash(S, c, 5 * u, pal.main, .9, .8);
    o.onImpact?.(c, 0);
  });
}

// ---- sakura: a petal storm closes in and blows apart ----
export function sakura(S, from, at, o) {
  const { pal, u } = o, c = at, tex = sprite(S, 'petal'), star = sprite(S, 'star'), B = S.batch, P = S.particles, T = 3.2, POP = 1.9;
  const ps = Array.from({ length: many(S, 320) }, () => ({
    a: rand(0, TAU), r: rand(2.5, 7) * u, h: rand(-3, 3) * u, sp: rand(1.4, 2.6), rot: rand(0, TAU), vr: rand(-5, 5),
    s: rand(.12, .22) * u, col: pick([pal.main, pal.main, pal.deep, pal.hi]), p: [0, 0, 0], v: null,
  }));
  S.add(T, (k, dt) => {
    const t = k * T;
    for (const q of ps) {
      q.rot += q.vr * dt;
      if (t < POP) {
        q.a += dt * q.sp * (1 + t * 1.2);
        q.r += (1.1 * u - q.r) * Math.min(1, dt * 1.1);
        q.h *= Math.pow(.5, dt);
        q.p = [c[0] + Math.cos(q.a) * q.r, c[1] + q.h + Math.sin(q.a) * q.r * .3, Math.sin(q.a) * q.r];
      } else {
        if (!q.v) { const s = rand(5, 14) * u, d = Math.hypot(q.p[0] - c[0], q.p[1] - c[1], q.p[2]) || 1; q.v = [(q.p[0] - c[0]) / d * s, (q.p[1] - c[1]) / d * s - 2 * u, q.p[2] / d * s]; }
        const dr = Math.pow(.92, dt * 60);
        q.v[0] *= dr; q.v[1] = q.v[1] * dr + 1.2 * u * dt; q.v[2] *= dr;
        q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      }
      const a = Math.min(1, t * 3) * (t > T - .8 ? (T - t) / .8 : 1);
      B.billboard(q.p, q.s, q.s * .85, q.rot, q.col, .38 * a, [], KIND.SPRITE, tex);
    }
    if (t < POP) {
      const g = easeIn(t / POP);
      B.billboard(c, (.5 + g * 1.6) * u, (.5 + g * 1.6) * u, 0, pal.deep, .3 + g * .5, [2.2], KIND.GLOW);
      B.billboard(c, (.3 + g) * u, (.3 + g) * u, t * 2, WHITE, .3 + g * .4, [], KIND.SPRITE, star);
      if (Math.random() < dt * 30) P.orbitIn(c, rand(1.5, 4) * u, { life: rand(.4, .8), size: rand(.04, .08) * u, color: pal.hi, turns: 1 });
    }
  });
  S.after(POP, () => {
    S.flash(1.3); S.shake(16); S.wave(c[0], c[1], 1.2, 1); S.ca(.025);
    shell(S, c, pal.main, .2 * u, 4 * u, .8, { rim: 2.4, I: 1 });
    ring(S, c, pal.hi, 5 * u, .7);
    burst(S, c, 1600, { speed: [2 * u, 12 * u], colors: [WHITE, pal.main, pal.hi], size: [.04 * u, .1 * u], life: [.5, 1.4], drag: .95, grav: 1.5 * u });
    o.onImpact?.(c, 0);
  });
}

// ---- dragon: a serpent of light loops up from the caster and dives into the target ----
export function dragon(S, from, to, o) {
  const { pal, u } = o, B = S.batch, P = S.particles, T = 1.5, side = to[0] >= from[0] ? 1 : -1;
  const top = innerHeight * .06 - 2 * u, c1 = [from[0] - side * 4 * u, Math.max(top, from[1] - 9 * u), 0], c2 = [to[0] + side * 4 * u, Math.max(top, Math.min(from[1], to[1]) - 10 * u), 0];
  const path = s => {
    const m = 1 - s, w = Math.sin(s * 15) * .45 * u * Math.sin(Math.PI * s);
    return [m * m * m * from[0] + 3 * m * m * s * c1[0] + 3 * m * s * s * c2[0] + s * s * s * to[0] + w,
      m * m * m * from[1] + 3 * m * m * s * c1[1] + 3 * m * s * s * c2[1] + s * s * s * to[1] + w * .6, Math.sin(s * 7) * 1.5 * u];
  };
  ring(S, from, pal.hi, 2.4 * u, .5); S.flash(.5); S.shake(6);
  let hit = false;
  S.add(T + .5, (k, dt) => {
    const t = k * (T + .5), head = easeIO(Math.min(1, t / T)), fade = t > T ? 1 - (t - T) / .5 : 1;
    const pts = [];
    for (let j = 0; j <= 36; j++) pts.push(path(Math.max(0, head - .3 * (1 - j / 36))));
    const hp = pts[36];
    B.strip(pts, 1.5 * u, pal.deep, .55 * fade, [12, .1, 7, 0], KIND.ENERGY, 'start');
    B.strip(pts, .62 * u, pal.main, .9 * fade, [16, .9, 11, 0], KIND.ENERGY, 'start');
    B.billboard(hp, .55 * u, .55 * u, 0, pal.hi, 1.3 * fade, [1.3, 1.5], KIND.SHELL);
    B.billboard(hp, 2.2 * u, 2.2 * u, 0, pal.main, .55 * fade, [2.2], KIND.GLOW);
    const back = pts[33];
    for (const sgn of [-1, 1]) {
      const dx = hp[0] - back[0], dy = hp[1] - back[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * sgn, ny = dx / l * sgn;
      const wob = Math.sin(S.time * 9 + sgn) * .4 * u;
      B.strip([hp, [hp[0] - dx / l * .8 * u + nx * .9 * u, hp[1] - dy / l * .8 * u + ny * .9 * u, hp[2]], [hp[0] - dx / l * 2 * u + nx * (1.4 * u + wob), hp[1] - dy / l * 2 * u + ny * (1.4 * u + wob), hp[2]]],
        .12 * u, pal.hi, .9 * fade, [3, 1, 5, 0], KIND.ENERGY, 'end');
    }
    const m = many(S, 18 * dt * 60 * fade);
    for (let i = 0; i < m; i++) {
      const p = pts[(Math.random() * 36) | 0];
      P.emit(p[0], p[1], p[2], rand(-1, 1) * u, rand(-1, 1) * u, rand(-1, 1) * u, { life: rand(.3, .8), size: rand(.04, .1) * u, color: pick(pal.sparks), drag: .95 });
    }
    if (!hit && t >= T) {
      hit = true;
      boom(S, to, o, 1.7);
      ring(S, to, pal.main, 5 * u, .8, { tilt: FLOOR, thick: .015 });
    }
  });
}

// ---- arrows: a sky circle opens and rains light onto the area ----
export function arrows(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, sky = [c[0], c[1] - above(c, 7 * u, 1.6 * u), 0], n = many(S, 70);
  circleAt(S, sky, 3.2 * u, FLOOR, pal, 3.4, .7);
  S.after(.4, () => { S.flash(.5); ring(S, sky, pal.hi, 4.5 * u, .6, { tilt: FLOOR }); });
  for (let i = 0; i < n; i++) S.after(.6 + i * 2 / n + rand(0, .04), () => {
    const g = planePoint(c, FLOOR, rand(-3.5, 3.5) * u, rand(-2.5, 2.5) * u), st = planePoint(sky, FLOOR, rand(-2.6, 2.6) * u, rand(-2.6, 2.6) * u);
    S.add(.2, k => {
      const h = lerp3(st, g, k), tl = lerp3(st, g, Math.max(0, k - .4));
      B.strip([tl, h], .16 * u, pal.main, 1, [3, 1.4, 10, 0], KIND.ENERGY, 'start');
      B.billboard(h, .25 * u, .25 * u, 0, pal.hi, 1, [2], KIND.GLOW);
    }, () => {
      ring(S, g, pal.hi, 1 * u, .35, { tilt: FLOOR, thick: .04 });
      glowFlash(S, g, .9 * u, pal.main, 1.2, .3, { tilt: FLOOR });
      burst(S, g, 30, { speed: [1 * u, 4 * u], colors: [WHITE, pal.main], size: [.03 * u, .06 * u], life: [.2, .5], drag: .93, grav: 10 * u, up: -3 * u });
      S.shake(3);
      if (i % 8 === 0) { S.wave(g[0], g[1], .3, .4); o.onImpact?.(g, i / 8 | 0); }
    });
  });
}

// ---- sword: a giant blade of light drops into the target ----
export function sword(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, room = Math.max(c[1], 3 * u), L = Math.min(9 * u, Math.max(3.5 * u, room * .62)), high = c[1] - Math.min(7 * u, Math.max(1.5 * u, room - L - 1.2 * u)), T = 2.6;
  let landed = false;
  const draw = (tipY, a) => {
    const tip = [c[0], tipY, 0], base = [c[0], tipY - L, 0], hilt = [c[0], tipY - L - 2.1 * u, 0];
    B.strip([base, tip], 3.2 * u, pal.deep, .45 * a, [3, 0, 3, 0], KIND.ENERGY, 'end');
    B.strip([base, tip], 1.3 * u, pal.main, .9 * a, [4, 1.2, 4, 0], KIND.ENERGY, 'end');
    B.strip([[c[0] - 1.9 * u, base[1], 0], [c[0] + 1.9 * u, base[1], 0]], .45 * u, pal.hi, a, [2, 1.4, 2, 0], KIND.ENERGY, 'mid');
    B.strip([base, hilt], .32 * u, pal.main, a, [2, 1, 2, 0], KIND.ENERGY);
    B.billboard(hilt, .35 * u, .35 * u, 0, pal.hi, 1.2 * a, [1.2, 1.5], KIND.SHELL);
    B.billboard([c[0], tipY - L * .5, 0], 2.5 * u, L * .7, 0, pal.deep, .25 * a, [2], KIND.GLOW);
  };
  S.add(T, (k, dt) => {
    const t = k * T;
    if (t < .7) { const g = easeOut(t / .7); draw(high - (1 - g) * 3 * u, g); S.shake(t * 3); return; }
    const d = Math.min(1, (t - .7) / .14), tipY = lerp(high, c[1] + .4 * u, easeIn(d));
    draw(tipY, t > T - .6 ? (T - t) / .6 : 1);
    if (!landed && d >= 1) {
      landed = true;
      S.flash(2); S.ca(.04); S.shake(32); S.wave(c[0], c[1], 1.7, 1.2); S.rays(c[0], c[1], 1, 1.6);
      S.after(.12, () => S.wave(c[0], c[1], .8, .9));
      shell(S, c, pal.main, .3 * u, 5 * u, .8, { rim: 2.2, I: 1 });
      ring(S, c, pal.hi, 9 * u, 1, { tilt: FLOOR, thick: .014 });
      glowFlash(S, c, 5 * u, pal.main, 1, 1.2, { tilt: FLOOR });
      burst(S, c, 3000, { speed: [3 * u, 15 * u], colors: pal.sparks.concat([WHITE]), size: [.04 * u, .12 * u], life: [.5, 1.6], drag: .95, grav: 3 * u, up: -3 * u });
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU + rand(-.3, .3), e = planePoint(c, FLOOR, Math.cos(a) * rand(4, 6) * u, Math.sin(a) * rand(4, 6) * u);
        bolt(S, c, e, pal.main, { r: .03 * u, glowR: .12 * u, branches: 2, life: .5 });
      }
      o.onImpact?.(c, 0);
    }
  });
}

// ---- barrier: a hexagon dome snaps up around the target, then shatters ----
export function barrier(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, tex = sprite(S, 'hex'), glyphs = glyphTextures(S), R = 2.8 * u, T = 3.2;
  let pulse = 0;
  S.flash(.5); S.shake(6);
  o.onImpact?.(c, 0);
  S.add(T, (k, dt) => {
    const t = k * T, inn = easeOut(Math.min(1, t / .35)), out = t > T - .3 ? (T - t) / .3 : 1, fl = .85 + .15 * Math.sin(t * 37) * Math.sin(t * 13);
    B.billboard(c, R * inn, R * inn, t * .15, pal.main, .95 * out * fl, [], KIND.SPRITE, tex);
    B.billboard(c, R * inn, R * inn, 0, pal.hi, .9 * out, [.012], KIND.RING);
    B.billboard(c, R * inn, R * inn, 0, pal.main, .5 * out, [4, 0], KIND.SHELL);
    B.billboard(c, R * 1.25, R * 1.25, 0, pal.deep, .22 * out, [3], KIND.GLOW);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + t * .9, p = [c[0] + Math.cos(a) * R * 1.25, c[1] + Math.sin(a) * R * .3 + R * .1, Math.sin(a) * R * 1.25];
      B.billboard(p, .28 * u * inn, .28 * u * inn, 0, pal.hi, .9 * out, [], KIND.SPRITE, glyphs[i]);
    }
    B.plane([c[0], c[1] + R * .95, 0], R * 1.1, FLOOR, 0, pal.main, .5 * out * inn, [.015], KIND.RING);
    if ((pulse += dt) > .45 && t < T - .5) { pulse = 0; ring(S, c, pal.hi, R * 1.12, .5, { thick: .01, I: .7 }); }
  }, () => {
    S.flash(.7); S.shake(10); S.wave(c[0], c[1], .7, .7);
    const n = many(S, 1400);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), s = rand(2, 7) * u, x = Math.cos(a), y = Math.sin(a);
      S.particles.emit(c[0] + x * R, c[1] + y * R, rand(-.4, .4) * R, x * s, y * s, rand(-1, 1) * s * .4, { life: rand(.4, 1.1), size: rand(.04, .09) * u, color: pick([pal.main, pal.hi, WHITE]), drag: .94, grav: 6 * u });
    }
  });
}

// ---- heal: a soft circle, rising spirals and floating crosses ----
export function heal(S, from, at, o) {
  const { pal, u } = o, c = at, P = S.particles, B = S.batch, plus = sprite(S, 'plus'), star = sprite(S, 'star'), T = 2.8, g = [c[0], c[1] + 1.4 * u, 0];
  circleAt(S, g, 2.3 * u, FLOOR, pal, T, .6);
  const crosses = [];
  let pulse = 0, plusT = 0, tick = 0;
  S.add(T, (k, dt) => {
    const t = k * T, fade = Math.min(1, t * 2) * (t > T - .6 ? (T - t) / .6 : 1);
    for (const s of [0, Math.PI]) {
      const a = t * 5 + s, p = planePoint(g, FLOOR, Math.cos(a) * 1.7 * u, Math.sin(a) * 1.7 * u);
      for (let i = 0; i < many(S, 4 * dt * 60); i++) P.emit(p[0] + rand(-.1, .1) * u, p[1], p[2], 0, -rand(2.5, 4) * u, 0, { life: rand(.8, 1.2), size: rand(.05, .1) * u, color: pick(pal.sparks), drag: .99, alpha: fade });
    }
    B.strip([g, [g[0], g[1] - 6 * u, 0]], 4 * u, pal.deep, .22 * fade, [2, 0, 2, 1.4], KIND.ENERGY);
    if ((plusT += dt) > .12 && t < T - .7) {
      plusT = 0;
      crosses.push({ p: [c[0] + rand(-2, 2) * u, c[1] + rand(-.5, 1.5) * u, rand(-1, 1) * u], s: rand(.25, .45) * u, age: 0, life: rand(1, 1.6) });
    }
    for (let i = crosses.length - 1; i >= 0; i--) {
      const q = crosses[i];
      q.age += dt; q.p[1] -= dt * 2 * u;
      if (q.age > q.life) { crosses.splice(i, 1); continue; }
      const a = Math.sin(Math.PI * q.age / q.life);
      B.billboard(q.p, q.s, q.s, 0, pal.hi, .7 * a, [], KIND.SPRITE, plus);
    }
    if (Math.random() < dt * 14) { const p = [c[0] + rand(-2, 2) * u, c[1] + rand(-2, 2) * u, 0]; glint(S, p, rand(.3, .6) * u, WHITE, star); }
    if ((pulse += dt) > .55 && t < T - .6) { pulse = 0; ring(S, g, pal.hi, 3 * u, .8, { tilt: FLOOR, thick: .02, I: .8 }); if (tick < 4) o.onImpact?.(c, tick++); }
  });
}

function glint(S, p, size, col, tex) {
  const r0 = rand(0, 1);
  S.add(.45, k => S.batch.billboard(p, size * Math.sin(Math.PI * k), size * Math.sin(Math.PI * k), r0 + k, col, 1, [], KIND.SPRITE, tex));
}

// ---- inferno: a fire tornado ----
export function inferno(S, from, at, o) {
  const { pal, u } = o, c = at, g = [c[0], c[1] + 1.6 * u, 0], H = 9 * u, T = 3, P = S.particles, B = S.batch;
  const fire = [pal.hi, pal.main, pal.main, pal.deep, WHITE];
  ring(S, g, pal.main, 5 * u, .7, { tilt: FLOOR });
  S.flash(.6); S.shake(10); S.wave(g[0], g[1], .6, .7);
  let tick = 0, hitT = 0;
  S.add(T, (k, dt) => {
    const t = k * T, grow = easeOut(Math.min(1, t / .5)), fade = t > T - .5 ? (T - t) / .5 : 1;
    const m = many(S, dt * 1800 * grow * fade);
    for (let i = 0; i < m; i++) {
      const h = Math.random(), rad = (.35 + h * h * 2.6) * u, a = rand(0, TAU);
      const x = Math.cos(a), z = Math.sin(a), sp = rand(3, 6);
      P.emit(g[0] + x * rad, g[1] - h * H * grow + z * rad * .2, z * rad, -z * rad * sp, -rand(2, 5) * u, x * rad * sp,
        { life: rand(.2, .45), size: rand(.06, .17) * u * (1 - h * .4), color: pick(fire), drag: .9 });
    }
    for (let r = 0; r < 3; r++) {
      const pts = [];
      for (let j = 0; j <= 22; j++) { const h = j / 22, a = h * 8 + t * 9 + r * 2.09, rad = (.3 + h * h * 2.4) * u; pts.push([g[0] + Math.cos(a) * rad, g[1] - h * H * grow + Math.sin(a) * rad * .2, Math.sin(a) * rad]); }
      B.strip(pts, .7 * u, pal.main, .55 * fade, [6, .5, 10, 0], KIND.ENERGY, 'start');
    }
    B.plane(g, 3.2 * u * grow, FLOOR, 0, pal.deep, .4 * fade, [2], KIND.GLOW);
    B.billboard([g[0], g[1] - H * .45, 0], 2.6 * u, H * .6 * grow, 0, pal.deep, .14 * fade, [2.2], KIND.GLOW);
    S.shake(3 * fade);
    if ((hitT += dt) > .35 && t < T - .4) { hitT = 0; o.onImpact?.(c, tick++); }
  }, () => burst(S, [g[0], g[1] - H * .5, 0], 1500, { speed: [2 * u, 10 * u], colors: fire, size: [.05 * u, .12 * u], life: [.4, 1.1], drag: .93, grav: -2 * u }));
}

// ---- starfall: shooting stars arc down around the target ----
export function starfall(S, from, at, o) {
  const { pal, u } = o, c = at, tex = sprite(S, 'star'), B = S.batch, P = S.particles, n = many(S, 20);
  for (let i = 0; i < n; i++) S.after(i * .1 + rand(0, .05), () => {
    const last = i === n - 1, end = last ? c.slice() : planePoint(c, FLOOR, rand(-3.5, 3.5) * u, rand(-2.5, 2.5) * u);
    const st = [end[0] - rand(5, 8) * u, end[1] - rand(9, 12) * u, 0], ctl = [st[0] + rand(4, 6) * u, st[1] - rand(0, 2) * u, 0];
    const sz = (last ? 1.1 : .55) * u;
    S.add(.5, (k, dt) => {
      const p = bez(st, ctl, end, easeIn(k) * .5 + k * .5);
      B.billboard(p, sz, sz, k * 6, WHITE, 1, [], KIND.SPRITE, tex);
      B.billboard(p, sz * 2.2, sz * 2.2, 0, pal.main, .6, [2.2], KIND.GLOW);
      for (let j = 0; j < many(S, 7 * dt * 60); j++) P.emit(p[0], p[1], 0, rand(-.6, .6) * u, rand(-.6, .6) * u, 0, { life: rand(.4, .9), size: rand(.04, .09) * u, color: pick(pal.sparks), drag: .95, grav: .8 * u });
    }, () => {
      glint(S, end, sz * (last ? 5 : 3), pal.hi, tex);
      if (last) boom(S, end, o, 1.6, i);
      else {
        ring(S, end, pal.hi, 1.6 * u, .45, { tilt: FLOOR });
        burst(S, end, 140, { speed: [1 * u, 6 * u], colors: [WHITE, pal.main, pal.hi], size: [.03 * u, .08 * u], life: [.3, .8], drag: .94, grav: 6 * u, up: -2 * u });
        S.flash(.35); S.shake(5);
        o.onImpact?.(end, i);
      }
    });
  });
}

// ---- missiles: a fan of homing orbs ----
export function missiles(S, from, to, o) {
  const { pal, u } = o, B = S.batch, P = S.particles, n = 14;
  ring(S, from, pal.hi, 2 * u, .45); S.flash(.4);
  for (let i = 0; i < n; i++) S.after(i * .055, () => {
    const a = -Math.PI / 2 + rand(-1.7, 1.7), R = rand(4, 7.5) * u;
    const ctl = [from[0] + Math.cos(a) * R, from[1] + Math.sin(a) * R, rand(-3, 3) * u], end = [to[0] + rand(-.6, .6) * u, to[1] + rand(-.6, .6) * u, 0];
    const dur = rand(.55, .85), hist = [];
    S.add(dur, (k, dt) => {
      const p = bez(from, ctl, end, easeIn(k) * .5 + k * .5);
      hist.push(p); if (hist.length > 12) hist.shift();
      B.strip(hist, .36 * u, pal.main, .9, [3, .9, 8, 0], KIND.ENERGY, 'start');
      B.billboard(p, .2 * u, .2 * u, 0, pal.hi, .9, [1.2, 1.5], KIND.SHELL);
      B.billboard(p, .7 * u, .7 * u, 0, pal.main, .35, [2.4], KIND.GLOW);
      for (let j = 0; j < many(S, 3 * dt * 60); j++) P.emit(p[0], p[1], p[2], rand(-1, 1) * u, rand(-1, 1) * u, 0, { life: rand(.2, .45), size: rand(.03, .07) * u, color: pick(pal.sparks) });
    }, () => {
      ring(S, end, pal.hi, 1.5 * u, .35);
      glowFlash(S, end, 1.4 * u, pal.main, 1.1, .35);
      burst(S, end, 110, { speed: [1.5 * u, 7 * u], colors: [WHITE, pal.main], size: [.03 * u, .08 * u], life: [.25, .7], drag: .93, grav: 4 * u });
      S.flash(.3); S.shake(5); if (i % 3 === 0) S.wave(end[0], end[1], .35, .45);
      o.onImpact?.(end, i);
    });
  });
}

// ---- orb: a giant sphere gathers in the sky, then falls ----
export function orb(S, from, at, o) {
  const { pal, u } = o, c = at, sky = [c[0], c[1] - above(c, 6.5 * u, 2.8 * u), 0], B = S.batch, P = S.particles, T = 1.9;
  const draw = (p, r, a) => {
    B.billboard(p, r, r, 0, pal.main, .75 * a, [3, .35], KIND.SHELL);
    B.billboard(p, r * .5, r * .5, 0, WHITE, .3 * a, [2.4], KIND.GLOW);
    B.billboard(p, r * 2.1, r * 2.1, 0, pal.deep, .3 * a, [2.4], KIND.GLOW);
    for (let i = 0; i < 3; i++) B.plane(p, r * (1.08 + i * .07), 1 + i * .5, S.time * (2 + i) + i * 2, i ? pal.hi : WHITE, .55 * a, [.02], KIND.RING);
  };
  S.add(T, (k, dt) => {
    const r = (.2 + 2.4 * easeOut(k)) * u * (1 + Math.sin(S.time * 30) * .02);
    draw(sky, r, 1);
    for (let i = 0; i < many(S, dt * 1600); i++) P.orbitIn(sky, rand(3.5, 9) * u, { life: rand(.5, 1), size: rand(.04, .1) * u, color: pick(pal.sparks), turns: rand(.4, 1) });
    for (let i = 0; i < many(S, dt * 500); i++) {
      const a = rand(0, TAU), d = rand(10, 16) * u, L = rand(.5, .9), p = [sky[0] + Math.cos(a) * d, sky[1] + Math.sin(a) * d, 0];
      P.emit(p[0], p[1], 0, (sky[0] - p[0]) / L, (sky[1] - p[1]) / L, 0, { life: L, size: rand(.03, .06) * u, color: pal.hi, drag: 1, alpha: .7 });
    }
    S.shake(k * 5);
  }, () => S.add(.4, k => {
    const p = lerp3(sky, c, easeIn(k));
    B.strip([sky, p], 3 * u, pal.deep, .35 * (1 - k * .5), [3, 0, 6, 0], KIND.ENERGY);
    draw(p, 2.6 * u, 1);
  }, () => {
    S.flash(2); S.ca(.05); S.shake(34); S.wave(c[0], c[1], 1.8, 1.2);
    S.after(.16, () => S.wave(c[0], c[1], 1, 1));
    shell(S, c, pal.main, 2 * u, 8 * u, 1.1, { rim: 2.4, I: .9 });
    ring(S, c, pal.hi, 10 * u, 1.1, { tilt: FLOOR, thick: .014 });
    ring(S, c, WHITE, 6 * u, .7);
    burst(S, c, 4500, { speed: [3 * u, 19 * u], colors: pal.sparks.concat([WHITE]), size: [.04 * u, .13 * u], life: [.6, 1.8], drag: .95, grav: 2 * u });
    glowFlash(S, c, 6 * u, pal.main, .9, 1);
    o.onImpact?.(c, 0);
  }));
}
